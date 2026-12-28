"""One-off CPU translation of STATIC UI vocabulary only. No production data,
network translation API, remote models at runtime, or keys. All weights checked.
Outputs are review candidates, not asserted native-speaker-reviewed translations."""
import argparse, hashlib, json, os, pathlib, re
import ctranslate2, sentencepiece as spm
from huggingface_hub import snapshot_download
from opencc import OpenCC
p=argparse.ArgumentParser();p.add_argument('--shard',type=int,required=True);p.add_argument('--shards',type=int,default=7);p.add_argument('--input',required=True);p.add_argument('--output',required=True);a=p.parse_args()
data=json.load(open(a.input));langs=[l for l in data['langs'] if l!='ky'];langs=['ky'] if a.shard==a.shards-1 else [l for i,l in enumerate(langs) if i%(a.shards-1)==a.shard]
def model_hash(path,expected):
 h=hashlib.sha256()
 with open(path,'rb') as f:
  for chunk in iter(lambda:f.read(1024*1024),b''):h.update(chunk)
 if h.hexdigest()!=expected:raise RuntimeError('Model hash mismatch '+str(path))
if langs==['ky']:
 repo='Zoowr/madlad400-3b-mt-ct2-int8'
 model=snapshot_download(repo_id=repo,allow_patterns=['model.bin','config.json','shared_vocabulary.json','spiece.model'])
 for name,sha in {'model.bin':'2725586867e4ed59b2d16ecdfb58ed80086c9d60084572e64afd8765d62cac3f','config.json':'5b74d87fd940afd7074813842dd5ca399fe288381e5a35d73fdef957cb6083b9','shared_vocabulary.json':'96a87e56790161e612568fd3a9917c3eb05100632dbda0eb0f202dfc1890d91d','spiece.model':'ef11ac9a22c7503492f56d48dce53be20e339b63605983e9f27d2cd0e0f3922c'}.items():model_hash(pathlib.Path(model)/name,sha)
 sp=spm.SentencePieceProcessor(model_file=model+'/spiece.model')
else:
 repo='mydubber-org/m2m100-418M-ct2-int8'
 model=snapshot_download(repo_id=repo,revision='71ff251',allow_patterns=['model.bin','config.json','shared_vocabulary.json','sentencepiece.bpe.model'])
 model_hash(pathlib.Path(model)/'model.bin','590e9c7e229e84de8affe7b15487660a286d3d76e44a4ca10e33099b198d9a76')
 sp=spm.SentencePieceProcessor(model_file=model+'/sentencepiece.bpe.model')
tr=ctranslate2.Translator(model,device='cpu',compute_type='int8',inter_threads=1,intra_threads=min(4,os.cpu_count() or 2))
out={};issues={}
cc=OpenCC('s2t')
def translate(rows,l,src):
 tgt={'zh-CN':'zh','zh-TW':'zh','fil':'tl'}.get(l,l)
 txt=[r['key'] if src=='en' else r['ko'] for r in rows]
 if l=='ky':
  tokens=[sp.encode('<2ky> '+v,out_type=str)+['</s>'] for v in txt]
  result=tr.translate_batch(tokens,beam_size=2,max_batch_size=32,max_decoding_length=90)
  translated=[sp.decode([t for t in item.hypotheses[0] if t not in ('</s>','<pad>','<unk>')]) for item in result]
 else:
  tokens=[['__'+src+'__']+sp.encode(v,out_type=str)+['</s>'] for v in txt]
  result=tr.translate_batch(tokens,target_prefix=[['__'+tgt+'__']]*len(txt),beam_size=2,max_batch_size=64,max_decoding_length=90)
  translated=[sp.decode([t for t in item.hypotheses[0][1:] if t not in ('</s>','<pad>','<unk>')]) for item in result]
 return [cc.convert(v) if l=='zh-TW' else v for v in translated]
def same(k,v):return not v.strip() or re.sub(r'\W','',k.casefold())==re.sub(r'\W','',v.casefold())
for l in langs:
 rows=data['requests'][l]; print('start',l,len(rows),flush=True)
 vals=translate(rows,l,'en');bad=[i for i,(r,v) in enumerate(zip(rows,vals)) if same(r['key'],v)]
 if bad:
  retry=translate([rows[i] for i in bad],l,'ko')
  for i,v in zip(bad,retry):
   if not same(rows[i]['key'],v):vals[i]=v
 out[l]={r['key']:v.strip() for r,v in zip(rows,vals)}
 issues[l]=[r['key'] for r,v in zip(rows,vals) if same(r['key'],v)]
 print('done',l,len(out[l]),'review unchanged',len(issues[l]),flush=True)
 pathlib.Path(a.output).parent.mkdir(parents=True,exist_ok=True)
 pathlib.Path(a.output).write_text(json.dumps({'packs':out,'unchanged':issues},ensure_ascii=False),encoding='utf-8')
