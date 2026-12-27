"""Fit a Veil token head over frozen, quantized BERT representations."""
import hashlib
import json
from pathlib import Path
import numpy as np
import onnx
from onnx import helper, numpy_helper, TensorProto
import onnxruntime as ort
from tokenizers import Tokenizer
import torch
from torch import nn

root = Path("dist")
source = root / "base/model.quant.onnx"
assert hashlib.sha256(source.read_bytes()).hexdigest() == "b227845ff4989c9f7383874b841895dfbdb9a4d7a20ceb39c3f187271894bf2a"
model = onnx.load(source)
hidden = next(n.output[0] for n in reversed(model.graph.node) if n.op_type == "LayerNormalization")
shape = ["batch", "sequence"]
model.graph.output.append(helper.make_tensor_value_info(hidden, TensorProto.FLOAT, shape+[512]))
options = ort.SessionOptions()
options.intra_op_num_threads = 4
session = ort.InferenceSession(model.SerializeToString(),options,providers=["CPUExecutionProvider"])
tokenizer = Tokenizer.from_file("dist/base/tokenizer.json")
tokenizer.no_padding()
tokenizer.no_truncation()
torch.manual_seed(72)
torch.set_num_threads(4)

def encode(split):
    rows = json.loads((root / (split+".json")).read_text(encoding="utf8"))
    encoded = [(tokenizer.encode(row["text"]),row["gold"]) for row in rows]
    encoded.sort(key=lambda pair:len(pair[0].ids))
    size = sum(len(e.ids)-2 for e,_ in encoded)
    x = np.empty((size,512),dtype=np.float32)
    y = np.zeros(size,dtype=np.int64)
    pos = 0
    for start in range(0,len(encoded),16):
        batch = encoded[start:start+16]
        ids = np.zeros((len(batch),len(batch[-1][0].ids)),dtype=np.int64)
        assert ids.shape[1] <= 512
        for i,(e,_) in enumerate(batch):
            ids[i,:len(e.ids)] = e.ids
        h, = session.run([hidden],{"input_ids":ids,"attention_mask":(ids!=0).astype(np.int64)})
        for i,(e,gold) in enumerate(batch):
            count = len(e.ids)-2
            x[pos:pos+count] = h[i,1:count+1]
            for j,(a,b) in enumerate(e.offsets[1:-1]):
                for s in gold:
                    if s["start"] < b and s["end"] > a:
                        y[pos+j] = {"PERSON":1,"ADDRESS":2,"ORG":3}[s["kind"]]
            pos += count
        if start % 1600 == 0:
            print(split,start,len(rows),flush=True)
    print("tokens",pos,np.bincount(y),flush=True)
    return torch.from_numpy(x),torch.from_numpy(y)

# The source and generated templates use BMP text. Check offsets before fitting.
for split in ("train","dev","workplace"):
    assert all(ord(c)<=65535 for c in (root/(split+".json")).read_text(encoding="utf8"))
x,y = encode("train")
vx,vy = encode("dev")
net = nn.Sequential(nn.Linear(512,128),nn.ReLU(),nn.Dropout(.15),nn.Linear(128,4))
opt = torch.optim.AdamW(net.parameters(),lr=.001)
loss = nn.CrossEntropyLoss(weight=torch.tensor([1.,2.,2.,2.]))
best = -1
for epoch in range(6):
    net.train()
    for idx in torch.randperm(len(y)).split(1024):
        opt.zero_grad()
        value = loss(net(x[idx]),y[idx])
        value.backward()
        opt.step()
    net.eval()
    with torch.no_grad():
        pred = net(vx).argmax(1)
        score = (2*((pred==vy)&(vy!=0)).sum()/((pred!=0).sum()+(vy!=0).sum())).item()
        print("epoch",epoch+1,"dev token F1",score,flush=True)
        if score > best:
            best = score
            params = [p.detach().numpy().copy() for p in net.parameters()]

model.graph.output.pop()
for i,param in enumerate(params):
    model.graph.initializer.append(numpy_helper.from_array(param.T.copy(),name=f"veil{i}"))
for op,inputs,out in [
    ("MatMul",[hidden,"veil0"],"veil_a"),("Add",["veil_a","veil1"],"veil_b"),
    ("Relu",["veil_b"],"veil_c"),("MatMul",["veil_c","veil2"],"veil_d"),
    ("Add",["veil_d","veil3"],"veil_logits")]:
    model.graph.node.append(helper.make_node(op,inputs,[out]))
model.graph.output.append(helper.make_tensor_value_info("veil_logits",TensorProto.FLOAT,shape+[4]))
onnx.checker.check_model(model)
onnx.save(model,"dist/veil.onnx")
print("Exported",Path("dist/veil.onnx").stat().st_size,flush=True)

