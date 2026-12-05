"""恢复已选定的开放授权照片：python scripts/download-photos.py。仅使用Python标准库。"""
from pathlib import Path
import hashlib
import json
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / 'data' / 'photo-assets.json'


def restore(photo):
    relative = photo['src'].lstrip('/')
    destination = (ROOT / 'public' / relative).resolve()
    if not destination.is_relative_to((ROOT / 'public' / 'images').resolve()):
        raise ValueError('图片目标必须位于 public/images 内')
    if destination.exists() and hashlib.sha256(destination.read_bytes()).hexdigest() == photo['sha256']:
        return f"已存在：{photo['id']}"
    request = urllib.request.Request(photo['downloadUrl'], headers={
        'User-Agent': 'ExploreChinaPhotoRestore/1.0 (open-license photo attribution retained)'
    })
    with urllib.request.urlopen(request, timeout=45) as response:
        raw = response.read()
    if hashlib.sha256(raw).hexdigest() != photo['sha256']:
        raise ValueError(f"图片已变化，请重新核验后更新清单：{photo['id']}")
    destination.parent.mkdir(parents=True, exist_ok=True)
    temporary = destination.with_suffix('.download')
    temporary.write_bytes(raw)
    temporary.replace(destination)
    return f"已恢复：{photo['id']}"


if __name__ == '__main__':
    photos = json.loads(MANIFEST.read_text(encoding='utf-8'))['assets']
    legacy = json.loads((ROOT / 'public/images/chengdu/credits.json').read_text(encoding='utf-8'))['assets']
    # 原成都8张已核验照片也可恢复；忽略历史pending条目。
    photos += [p for p in legacy if p['verificationStatus'] == 'verified' and p.get('downloadUrl') and p.get('sha256')]
    with ThreadPoolExecutor(max_workers=2) as executor:
        for message in executor.map(restore, photos):
            print(message, flush=True)
    print(f'完成：{len(photos)} 张。授权与署名信息保留于 data/photo-assets.json 及成都 credits.json。')
