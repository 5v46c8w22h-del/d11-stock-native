import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { addProduct, deleteProduct, getProducts, Product, updateProduct } from '../src/database';

const blue = '#2878F0';
const blank = (): Product => ({ id: String(Date.now()), brand:'苹果', model:'', capacity:'128G', color:'', barcode:'', quantity:1, status:'在库', simStatus:'正常', fingerprintStatus:'正常', screenStatus:'原装', batteryHealth:'', notes:'', imageUri:'', updatedAt:new Date().toISOString() });

export default function Home() {
  const db = useSQLiteContext();
  const [products,setProducts] = useState<Product[]>([]);
  const [tab,setTab] = useState<'home'|'stock'|'sync'>('home');
  const [editing,setEditing] = useState<Product|null>(null);
  const [scanner,setScanner] = useState(false);
  const [permission,requestPermission] = useCameraPermissions();
  const [query,setQuery] = useState('');
  const [api,setApi] = useState('http://192.168.1.100:8765');
  const [syncing,setSyncing] = useState(false);
  const [message,setMessage] = useState('');

  async function refresh(){ setProducts(await getProducts(db)); }
  useEffect(()=>{ refresh(); },[]);
  const total = products.reduce((n,p)=>n+Number(p.quantity||0),0);

  async function save(){
    if(!editing?.model.trim()){Alert.alert('提示','请填写商品型号');return;}
    const item={...editing,updatedAt:new Date().toISOString()};
    if(products.some(p=>p.id===item.id)) await updateProduct(db,item); else await addProduct(db,item);
    setEditing(null); await refresh(); setMessage('已保存到手机本地');
  }
  async function scanStart(){
    if(!permission?.granted){const p=await requestPermission();if(!p.granted)return;}
    setScanner(true);
  }
  async function onBarcode(result:any){
    setScanner(false);
    const code=String(result.data||'');
    const duplicate=products.find(p=>p.barcode===code);
    if(duplicate){Alert.alert('重复条码',`${code} 已存在：${duplicate.model}`);return;}
    setEditing({...blank(),barcode:code,model:''});
  }
  async function photo(){
    const r=await ImagePicker.launchCameraAsync({quality:0.75});
    if(!r.canceled && editing) setEditing({...editing,imageUri:r.assets[0].uri});
  }
  async function sync(){
    setSyncing(true); setMessage('');
    try{
      const local=await getProducts(db);
      const response=await fetch(`${api.replace(/\/$/,'')}/api/sync/push`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(local.map(p=>({id:p.id,brand:p.brand,model:p.model,capacity:p.capacity,color:p.color,barcode:p.barcode,condition_note:p.notes,sim_status:p.simStatus,fingerprint_status:p.fingerprintStatus,screen_status:p.screenStatus,battery_health:p.batteryHealth,quantity:p.quantity,status:p.status,updated_at:p.updatedAt})))});
      if(!response.ok) throw new Error('电脑服务返回错误');
      const pull=await fetch(`${api.replace(/\/$/,'')}/api/sync/pull`);
      if(!pull.ok) throw new Error('读取电脑数据失败');
      const data=await pull.json();
      for(const p of data.items||[]){
        const item:Product={id:p.id,brand:p.brand||'',model:p.model||'',capacity:p.capacity||'',color:p.color||'',barcode:p.barcode||'',quantity:p.quantity||0,status:p.status||'在库',simStatus:p.sim_status||'',fingerprintStatus:p.fingerprint_status||'',screenStatus:p.screen_status||'',batteryHealth:p.battery_health||'',notes:p.condition_note||'',imageUri:'',updatedAt:p.updated_at||new Date().toISOString()};
        await updateProduct(db,item,true);
      }
      await refresh();setMessage('同步完成');
    }catch(e:any){setMessage(`同步失败：${e.message}。请确认手机与电脑同一 Wi-Fi，电脑服务已启动，且 API 地址正确。`);}
    finally{setSyncing(false);}
  }

  if(scanner) return <SafeAreaView style={{flex:1,background:'#000'}}><CameraView style={{flex:1}} facing="back" onBarcodeScanned={onBarcode} barcodeScannerSettings={{barcodeTypes:['ean13','ean8','code128','code39','qr']}}/><Pressable style={s.scanClose} onPress={()=>setScanner(false)}><Text style={{color:'#fff',fontSize:18}}>关闭扫码</Text></Pressable></SafeAreaView>;

  return <SafeAreaView style={s.safe}>
    <View style={s.header}><View style={s.logo}><Text style={{color:'#fff',fontWeight:'900'}}>D11</Text></View><View><Text style={s.brand}>D11 STOCK</Text><Text style={s.sub}>手机库存管理</Text></View><View style={{flex:1}}/><Text style={s.local}>● 本机独立存储</Text></View>
    {tab==='home' ? <ScrollView contentContainerStyle={s.content}>
      <Text style={s.eyebrow}>MOBILE INVENTORY</Text><Text style={s.h1}>库存工作台</Text><Text style={s.muted}>数据保存在 iPhone，本地离线可用。</Text>
      <View style={s.stats}><View style={s.stat}><Text style={s.muted}>商品种类</Text><Text style={s.statNum}>{products.length}</Text></View><View style={s.stat}><Text style={s.muted}>库存总数</Text><Text style={s.statNum}>{total}</Text></View></View>
      <View style={s.actions}><Pressable style={s.action} onPress={()=>setEditing(blank())}><Text style={s.actionIcon}>＋</Text><Text style={s.actionTitle}>新增商品</Text><Text style={s.muted}>手动录入</Text></Pressable><Pressable style={s.action} onPress={scanStart}><Text style={s.actionIcon}>⌗</Text><Text style={s.actionTitle}>连续扫码</Text><Text style={s.muted}>相机识别条码</Text></Pressable></View>
      <View style={s.rowBetween}><Text style={s.section}>最近商品</Text><Pressable onPress={()=>setTab('stock')}><Text style={{color:blue}}>全部 ›</Text></Pressable></View>
      {products.slice(0,6).map(p=><Pressable key={p.id} style={s.item} onPress={()=>setEditing(p)}><View style={s.thumb}>▣</View><View style={{flex:1}}><Text style={s.itemTitle}>{p.model}</Text><Text style={s.muted}>{p.brand} · {p.capacity} · {p.color}</Text></View><Text style={{color:blue,fontWeight:'700'}}>×{p.quantity}</Text></Pressable>)}
    </ScrollView> : tab==='stock' ? <View style={s.content}><Text style={s.h1}>库存管理</Text><TextInput style={s.input} placeholder="搜索型号、条码、颜色" value={query} onChangeText={setQuery}/><FlatList data={products.filter(p=>[p.model,p.barcode,p.color,p.brand].join(' ').toLowerCase().includes(query.toLowerCase()))} keyExtractor={p=>p.id} renderItem={({item})=><View style={s.item}><Pressable style={{flex:1}} onPress={()=>setEditing(item)}><Text style={s.itemTitle}>{item.model}</Text><Text style={s.muted}>{item.brand} · {item.capacity} · {item.barcode}</Text></Pressable><Pressable onPress={()=>Alert.alert('删除商品',`确定删除 ${item.model}？`,[{text:'取消'},{text:'删除',style:'destructive',onPress:async()=>{await deleteProduct(db,item.id);refresh();}}])}><Text style={{color:'#D65B5B'}}>删除</Text></Pressable></View>}/></View> : <ScrollView contentContainerStyle={s.content}><Text style={s.h1}>同步中心</Text><Text style={s.muted}>手机先独立保存，连接同一 Wi-Fi 后与电脑同步。</Text><Text style={s.label}>电脑服务地址</Text><TextInput style={s.input} autoCapitalize="none" value={api} onChangeText={setApi} placeholder="http://电脑IP:8765"/><Pressable style={s.primary} onPress={sync} disabled={syncing}><Text style={s.primaryText}>{syncing?'同步中…':'立即同步'}</Text></Pressable>{!!message&&<Text style={s.muted}>{message}</Text>}</ScrollView>}
    <View style={s.nav}><Pressable onPress={()=>setTab('home')}><Text style={tab==='home'?s.navActive:s.navText}>⌂  首页</Text></Pressable><Pressable onPress={()=>setTab('stock')}><Text style={tab==='stock'?s.navActive:s.navText}>▣  库存</Text></Pressable><Pressable onPress={scanStart}><Text style={s.navText}>⌗  扫码</Text></Pressable><Pressable onPress={()=>setTab('sync')}><Text style={tab==='sync'?s.navActive:s.navText}>↻  同步</Text></Pressable></View>
    <Modal visible={!!editing} animationType="slide" onRequestClose={()=>setEditing(null)}><SafeAreaView style={s.safe}><ScrollView contentContainerStyle={s.content}><View style={s.rowBetween}><Text style={s.h1}>商品资料</Text><Pressable onPress={()=>setEditing(null)}><Text style={{color:blue}}>关闭</Text></Pressable></View>
      {(['brand','model','capacity','color','barcode','quantity','simStatus','fingerprintStatus','screenStatus','batteryHealth','notes'] as const).map(k=><View key={k}><Text style={s.label}>{{brand:'品牌',model:'商品型号',capacity:'容量',color:'颜色',barcode:'条码 / 身份编码',quantity:'库存数量',simStatus:'插卡状态',fingerprintStatus:'指纹状态',screenStatus:'屏幕状态',batteryHealth:'电池健康度',notes:'异常项 / 备注'}[k]}</Text><TextInput style={s.input} value={String(editing?.[k]??'')} onChangeText={v=>setEditing(old=>old?({...old,[k]:k==='quantity'?Number(v):v}):old)} keyboardType={k==='quantity'?'numeric':'default'}/></View>)}
      <Pressable style={s.secondary} onPress={photo}><Text style={{color:blue,fontWeight:'700'}}>拍摄商品照片</Text></Pressable><Pressable style={s.primary} onPress={save}><Text style={s.primaryText}>保存到 iPhone</Text></Pressable>
    </ScrollView></SafeAreaView></Modal>
  </SafeAreaView>;
}
const s=StyleSheet.create({safe:{flex:1,background:'#F5F7FB'},header:{height:62,background:'#fff',paddingHorizontal:18,flexDirection:'row',alignItems:'center',gap:10,borderBottomWidth:1,borderColor:'#E9EDF4'},logo:{width:38,height:38,borderRadius:11,background:blue,alignItems:'center',justifyContent:'center'},brand:{fontWeight:'900',fontSize:14,color:'#172033'},sub:{fontSize:10,color:'#98A2B3',marginTop:2},local:{fontSize:10,color:'#159B69'},content:{padding:18,paddingBottom:35},eyebrow:{fontSize:10,color:blue,letterSpacing:1.5,fontWeight:'700'},h1:{fontSize:25,fontWeight:'800',color:'#172033',marginTop:6,marginBottom:6},muted:{fontSize:11,color:'#929DAF',marginTop:4},stats:{flexDirection:'row',gap:10,marginTop:20},stat:{flex:1,background:'#fff',padding:16,borderRadius:14,borderWidth:1,borderColor:'#E9EDF4'},statNum:{fontSize:28,fontWeight:'800',marginTop:8,color:'#172033'},actions:{flexDirection:'row',gap:10,marginTop:12},action:{flex:1,background:'#fff',padding:15,borderRadius:14,borderWidth:1,borderColor:'#E9EDF4'},actionIcon:{fontSize:26,color:blue},actionTitle:{fontWeight:'700',fontSize:13,marginTop:8,color:'#172033'},rowBetween:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:22,marginBottom:10},section:{fontSize:15,fontWeight:'800',color:'#172033'},item:{flexDirection:'row',alignItems:'center',gap:12,background:'#fff',padding:13,borderRadius:12,marginBottom:8,borderWidth:1,borderColor:'#E9EDF4'},thumb:{width:42,height:46,borderRadius:10,background:'#EFF4FB',alignItems:'center',justifyContent:'center',color:blue},itemTitle:{fontSize:13,fontWeight:'700',color:'#172033'},nav:{height:62,background:'#fff',borderTopWidth:1,borderColor:'#E9EDF4',flexDirection:'row',justifyContent:'space-around',alignItems:'center'},navText:{color:'#929DAF',fontSize:12},navActive:{color:blue,fontWeight:'800',fontSize:12},input:{height:44,background:'#fff',borderWidth:1,borderColor:'#E3E9F2',borderRadius:10,paddingHorizontal:12,marginTop:6,marginBottom:10,fontSize:13,color:'#172033'},label:{fontSize:11,fontWeight:'700',color:'#68758A',marginTop:10},primary:{height:48,background:blue,borderRadius:11,alignItems:'center',justifyContent:'center',marginTop:16},primaryText:{color:'#fff',fontWeight:'800'},secondary:{height:44,borderRadius:10,borderWidth:1,borderColor:'#CFE0FF',alignItems:'center',justifyContent:'center',marginTop:14},scanClose:{position:'absolute',top:55,left:20,background:'#333A',padding:12,borderRadius:9}});
