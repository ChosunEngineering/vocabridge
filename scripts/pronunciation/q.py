import onnx,numpy as np
from onnx import numpy_helper as nh, helper as h
from onnxruntime.quantization.matmul_nbits_quantizer import MatMulNBitsQuantizer
from onnxruntime.quantization import quantize_dynamic,QuantType
def packconv(m,min_size=20000):
    g=m.graph; ini={i.name:i for i in g.initializer}; new=[]
    for n in list(ini):
        i=ini[n]
        if i.data_type!=1: continue
        a=nh.to_array(i)
        if a.size<min_size or '_scales' in n or '_Q' in n or a.ndim<2: continue
        ax=0; r=np.abs(a).reshape(a.shape[0],-1).max(1); sc=np.where(r>0,r/127,1).astype(np.float32)
        q=np.clip(np.round(a/sc.reshape([-1]+[1]*(a.ndim-1))),-127,127).astype(np.int8)
        g.initializer.remove(i); g.initializer.extend([nh.from_array(q,n+'_q'),nh.from_array(sc,n+'_s'),nh.from_array(np.zeros_like(sc,dtype=np.int8),n+'_z')])
        new.append(h.make_node('DequantizeLinear',[n+'_q',n+'_s',n+'_z'],[n],axis=0,name=n+'_dq')); print('pack',n,a.shape)
    for x in reversed(new): g.node.insert(0,x)
    return m
import os
for b in (4,8):
    m=onnx.load('hub.onnx'); q=MatMulNBitsQuantizer(m,bits=b,block_size=32,is_symmetric=True,accuracy_level=4); q.process(); mm=packconv(q.model.model); onnx.save(mm,f'hub_q{b}.onnx'); print(b,os.path.getsize(f'hub_q{b}.onnx')/1e6)
