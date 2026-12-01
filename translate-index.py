"""Build the published Chinese titles and concise abstract summaries."""
import argparse
import hashlib
import json
import os
import re
from pathlib import Path

import ctranslate2
import sentencepiece as spm

ROOT = Path(__file__).resolve().parent
SKIP = re.compile(r"^(?:funding|history|supplemental material|data availability|acknowledg)|(?:paper|article) (?:was|has been) accepted by", re.I)
PURPOSE = re.compile(r"\b(?:we (?:study|examine|investigate|consider|analy[sz]e)|this (?:paper|study))\b", re.I)
METHOD = re.compile(r"\b(?:we (?:develop|formulate|estimate|construct|build|propose)|model|experiment|using data)\b", re.I)
RESULT = re.compile(r"\b(?:we (?:find|show|prove|demonstrate|establish)|(?:results|findings) (?:show|indicate|suggest|reveal))\b", re.I)
EDITORIAL_ONLY = re.compile(r"^[▁\s]*(?:这(?:篇|份)?论文|本文)(?:已)?(?:由|被)[^。]{0,120}(?:接受|接收)[.。]*$")


def excerpts(abstract):
    abstract = re.split(r"\b(?:(?:Funding|Supplemental Material|Data Availability|Acknowledgments):|This (?:paper|article) (?:was|has been) accepted by)", abstract, flags=re.I)[0]
    sentences = [
        re.sub(r"^(?:Problem definition|Academic / Practical Relevance|Methodology(?:/results)?|Results|Managerial implications):\s*", "", line, flags=re.I)
        for line in re.split(r"(?<=[.!?])\s+(?=[A-Z])", abstract.strip())
        if not SKIP.match(line) and len(line.split()) >= 5
    ]
    if any("\u4e00" <= char <= "\u9fff" for char in abstract[:50]):
        return [abstract]
    if not sentences:
        return [abstract] if abstract else []
    objective = next((i for i, line in enumerate(sentences) if PURPOSE.search(line)), 0)
    result = next((i for i, line in enumerate(sentences) if RESULT.search(line)), len(sentences) - 1)
    method = next((i for i, line in enumerate(sentences) if i not in (objective, result) and METHOD.search(line)), None)
    selected = sorted({objective, result, *([method] if method is not None else [])})
    return [" ".join(sentences[i].split()[:85]) for i in selected]


def compact(parts):
    result = []
    for part in parts:
        part = re.sub(r"\s+", "", part).strip("。！？；")
        if part and part not in result:
            result.append(part)
    return "。".join(result) + "。" if result else ""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("model", type=Path)
    parser.add_argument("--threads", type=int, default=min(8, os.cpu_count() or 2))
    args = parser.parse_args()
    tokenizer = spm.SentencePieceProcessor(model_file=str(args.model / "sentencepiece.model"))
    translator = ctranslate2.Translator(
        str(args.model / "model"), device="cpu", compute_type="int8",
        inter_threads=2, intra_threads=max(1, args.threads // 2)
    )
    output = ROOT / "zh"
    output.mkdir(exist_ok=True)
    sources = {path.stem: json.loads(path.read_text(encoding="utf-8"))
               for path in (ROOT / "catalog").glob("*.json") if path.stem != "index"}
    sources["recent"] = json.loads((ROOT / "snapshot.json").read_text(encoding="utf-8"))["papers"]
    for venue in ["recent", *sorted(key for key in sources if key != "recent")]:
        records = sources[venue]
        path = output / (venue + ".json")
        cached = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
        data = {}
        missing = []
        for paper in records:
            signature = hashlib.sha256((paper["title"] + "\n" + paper.get("abstract", "")).encode()).hexdigest()[:16]
            entry = cached.get(paper["doi"])
            if entry and entry[2] == signature and not EDITORIAL_ONLY.match(entry[1]):
                data[paper["doi"]] = entry
            else:
                missing.append((paper, signature))
        for start in range(0, len(missing), 96):
            inputs = []
            sections = []
            for paper, signature in missing[start:start+96]:
                abstract = excerpts(paper.get("abstract", ""))
                sections.append((paper["doi"], signature, 1 + len(abstract)))
                inputs.extend([paper["title"], *abstract])
            tokens = tokenizer.encode(inputs, out_type=str)
            translations = translator.translate_batch(tokens, batch_type="tokens", max_batch_size=1300,
                                                       beam_size=1, max_decoding_length=150)
            values = tokenizer.decode([item.hypotheses[0] for item in translations])
            for doi, signature, size in sections:
                title, *summary = values[:size]
                del values[:size]
                if not re.search(r"[\u3400-\u9fff]", title):
                    raise ValueError(f"Unexpected translation for {doi}: {title}")
                data[doi] = [title, compact(summary), signature]
            temp = path.with_suffix(".tmp")
            temp.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
            temp.replace(path)
            print(venue, len(data), "/", len(records), flush=True)
        if not missing or not records:
            path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


if __name__ == "__main__":
    main()
