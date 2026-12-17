import { lstat, open, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

// A watcher event is a hint, not proof that executable source changed. In particular,
// reads/metadata notifications must not repeatedly interrupt an unchanged API.
export async function createDevelopmentSourceObserver(paths) {
  let previous=new Map();
  async function inventory() {
    const found=new Map();let entries=0;
    for(const {directory,accept=()=>true,descend=()=>true} of paths) {
      const visit=async(relative='')=>{
        const current=path.join(directory,relative),info=await lstat(current);
        if(!info.isDirectory()||info.isSymbolicLink())throw new Error('Development source directory is unavailable or unsafe.');
        for(const entry of await readdir(current,{withFileTypes:true})) {
          if(++entries>50000)throw new Error('Development source observation exceeds its entry bound.');
          const name=relative?path.join(relative,entry.name):entry.name,file=path.join(directory,name);
          if(entry.isDirectory()){if(descend(name))await visit(name);continue;}
          if(entry.isSymbolicLink()){if(accept(name)||descend(name))throw new Error('Development source links are outside the watched source contract.');continue;}
          if(!accept(name))continue;
          if(!entry.isFile())throw new Error('Development source is not a regular file.');
          const before=await lstat(file),stamp=[before.dev,before.ino,before.size,before.mtimeMs].join(':');
          if(before.isSymbolicLink()||!before.isFile())throw new Error('Development source changed its file type.');
          const cached=previous.get(file);
          if(cached?.stamp===stamp){found.set(file,cached);continue;}
          const handle=await open(file,'r'),digest=createHash('sha256'),buffer=Buffer.alloc(65536);let bytes=0;
          try {
            for(;;){const next=await handle.read(buffer,0,buffer.length,bytes);if(!next.bytesRead)break;bytes+=next.bytesRead;if(bytes>before.size)throw new Error('Development source changed during observation.');digest.update(buffer.subarray(0,next.bytesRead));}
            const after=await handle.stat(),current=await lstat(file);
            if(bytes!==before.size||after.dev!==before.dev||after.ino!==before.ino||after.size!==before.size||after.mtimeMs!==before.mtimeMs
              ||current.isSymbolicLink()||current.dev!==before.dev||current.ino!==before.ino||current.size!==before.size||current.mtimeMs!==before.mtimeMs)throw new Error('Development source changed during observation.');
            found.set(file,{stamp,sha256:digest.digest('hex')});
          } finally {await handle.close();}
        }
      };
      await visit();
    }
    return found;
  }
  previous=await inventory();
  return {async changed(){const current=await inventory();const changed=current.size!==previous.size||[...current].some(([file,value])=>previous.get(file)?.sha256!==value.sha256);previous=current;return changed;}};
}
