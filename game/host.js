export function insetStyles(state,style){
  if(!state?.safeArea)return;
  for(const edge of ['top','right','bottom','left']){
    const px=Number(state.safeArea[edge]);
    style.setProperty('--toy-'+edge,(Number.isFinite(px)?Math.max(0,px):0)+'px');
  }
}

export async function connectHost(api,style,resize){
  if(!api?.isSupport)return null;
  const supports=async name=>{
    try{return await api.isSupport(name)}catch{return false}
  };
  const apply=state=>{insetStyles(state,style);resize()};
  const state=async()=>{
    if(typeof api.getContainerState==='function'&&await supports('getContainerState')){
      try{apply(await api.getContainerState())}catch{}
    }
    if(typeof api.onContainerChange==='function'&&await supports('onContainerChange')){
      try{await api.onContainerChange(apply)}catch{}
    }
  };
  const [,album]=await Promise.all([state(),supports('saveImageToAlbum')]);
  if(!album||typeof api.saveImageToAlbum!=='function')return null;
  return canvas=>{
    let base64Data=canvas.toDataURL('image/png');
    if(base64Data.length>4800000)base64Data=canvas.toDataURL('image/jpeg',.92);
    if(base64Data.length>4800000)base64Data=canvas.toDataURL('image/jpeg',.8);
    return api.saveImageToAlbum({base64Data,hintMsg:'保存本局画笺到相册'});
  };
}
