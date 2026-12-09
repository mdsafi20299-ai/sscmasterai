"""Build standalone GPL-2.0 dictionary data; app code is not part of this data work.
Requires wordfreq==3.1.1. Input: JSON from the attributed source in manifest.json.
Run: python3 scripts/build_vocabulary.py /tmp/vocabulary/dictionary.json
"""
import json, re, sys, hashlib
from pathlib import Path
from wordfreq import zipf_frequency
source = Path(sys.argv[1])
data = json.loads(source.read_text())
overrides = {
 'i':'আমি', 'a':'একটি', 'an':'একটি', 'the':'নির্দিষ্ট ব্যক্তি বা বস্তু বোঝায়', 'to':'দিকে; প্রতি; করতে', 'on':'উপরে; চালু', 'in':'ভিতরে; মধ্যে', 'at':'এ; স্থানে', 'me':'আমাকে', 'you':'তুমি; আপনি', 'he':'সে (ছেলে)', 'she':'সে (মেয়ে)', 'it':'এটি', 'we':'আমরা', 'they':'তারা', 'his':'তার (ছেলের)', 'her':'তাকে; তার (মেয়ের)', 'him':'তাকে (ছেলেকে)', 'us':'আমাদেরকে', 'them':'তাদেরকে', 'my':'আমার', 'your':'তোমার; আপনার', 'our':'আমাদের', 'their':'তাদের', 'its':'এটির', 'of':'এর', 'for':'জন্য', 'from':'থেকে', 'with':'সঙ্গে', 'be':'হওয়া; থাকা', 'is':'হয়; আছে', 'are':'হয়; আছ; আছে', 'was':'ছিল', 'were':'ছিল', 'have':'থাকা; আছে', 'has':'আছে; রয়েছে', 'do':'করা', 'does':'করে', 'go':'যাওয়া', 'goes':'যায়', 'went':'গেল; গিয়েছিল', 'gone':'গিয়েছে; যাওয়া হয়েছে', 'going':'যাচ্ছে; যাওয়া', 'read':'পড়া', 'apple':'আপেল', 'theory':'তত্ত্ব', 'knowledge':'জ্ঞান', 'honesty':'সততা', 'approximately':'প্রায়; আনুমানিকভাবে', 'aberrant':'অস্বাভাবিক; বিচ্যুত', 'meant':'বোঝাতে চেয়েছিল; উদ্দেশ্য ছিল', 'university':'বিশ্ববিদ্যালয়', 'camera':'ক্যামেরা',
}
data.update({k:[v] for k,v in overrides.items()})
short={'a','i','an','as','at','be','by','do','go','he','if','in','is','it','me','my','no','of','on','or','so','to','up','us','we','am','ox'}
words=[]
for w, meanings in data.items():
 if not re.fullmatch('[a-z]+',w) or (len(w)<3 and w not in short): continue
 if not isinstance(meanings,list): continue
 clean=[str(m).strip() for m in meanings if re.search('[\u0980-\u09ff]',str(m))]
 if not clean: continue
 frequency=zipf_frequency(w,'en')
 if frequency < 2.0: continue
 words.append((w,'; '.join(dict.fromkeys(clean[:3])),frequency))
words.sort(key=lambda x:(-x[2],x[0]))
assert len(words)>=7000,len(words)
academic=set('analysis concept theory evidence hypothesis evaluate assessment abstract objective method research principle strategy structure context interpretation significant coherent coherent implication inference relevant criterion criteria curriculum potential perception phenomenon correlation perspective quantitative qualitative empirical'.split())
verbs=set('go do make take come see give get eat write read speak run know find tell say buy bring begin break choose drive drink fall feel keep leave meet pay put send sit sleep stand teach think understand win work study learn explain enjoy improve complete decide develop discover include manage prepare protect receive remember suggest compare create identify solve'.split())
output=Path('public/vocabulary'); output.mkdir(parents=True,exist_ok=True)
for group,entries in [('useful',words[:2000]),('advanced',words[2000:7000])]:
 rows=[{'word':'I' if w=='i' else w,'meaning':m,'frequency':f,'rank':idx+1,'category':'academic' if w in academic else 'verbs' if w in verbs else 'general'} for idx,(w,m,f) in enumerate(entries)]
 (output/f'{group}.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':'))+'\n')
manifest={'version':1,'counts':{'useful':2000,'advanced':5000},'license':'GPL-2.0','sources':[{'name':'Ankur English–Bengali Dictionary via Ridmik Dictionary','url':'https://github.com/rafi-kamal/Bangla-Dictionary','license':'GPL-2.0'},{'name':'Md Zakaria Hossen JSON conversion','url':'https://github.com/zakariahossen/English-Bangla-Dictionary','license':'MIT (conversion; underlying dictionary retained under GPL-2.0)'},{'name':'wordfreq 3.1.1','url':'https://github.com/rspeer/wordfreq','license':'Apache-2.0 code / CC-BY-SA-4.0 frequency data'}], 'inputSha256':hashlib.sha256(source.read_bytes()).hexdigest(),'review':'Source-derived meanings; common function words corrected. Structural validation and translation spot checks only, not a full editorial review of all 7000 entries. Advanced is frequency-ranked, not certified IELTS level. JSON files are the complete preferred editable source for this separate data work.'}
(output/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print('Published standalone source JSON:',len(words[:2000]),len(words[2000:7000]))
