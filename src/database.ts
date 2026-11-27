import type { SQLiteDatabase } from 'expo-sqlite';

export type Product = {
  id:string; brand:string; model:string; capacity:string; color:string; barcode:string;
  quantity:number; status:string; simStatus:string; fingerprintStatus:string;
  screenStatus:string; batteryHealth:string; notes:string; imageUri:string; updatedAt:string;
};

export async function initializeDatabase(db:SQLiteDatabase){
  await db.execAsync(`PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY NOT NULL, brand TEXT, model TEXT NOT NULL, capacity TEXT,
      color TEXT, barcode TEXT, quantity INTEGER DEFAULT 1, status TEXT DEFAULT '在库',
      simStatus TEXT, fingerprintStatus TEXT, screenStatus TEXT, batteryHealth TEXT,
      notes TEXT, imageUri TEXT, updatedAt TEXT
    );`);
}
export async function getProducts(db:SQLiteDatabase):Promise<Product[]>{
  return await db.getAllAsync<Product>('SELECT * FROM products ORDER BY updatedAt DESC');
}
export async function addProduct(db:SQLiteDatabase,p:Product){
  await db.runAsync(`INSERT INTO products VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    p.id,p.brand,p.model,p.capacity,p.color,p.barcode,p.quantity,p.status,p.simStatus,p.fingerprintStatus,p.screenStatus,p.batteryHealth,p.notes,p.imageUri,p.updatedAt);
}
export async function updateProduct(db:SQLiteDatabase,p:Product,upsert=false){
  const sql=upsert?`INSERT INTO products VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET brand=excluded.brand,model=excluded.model,capacity=excluded.capacity,color=excluded.color,barcode=excluded.barcode,quantity=excluded.quantity,status=excluded.status,simStatus=excluded.simStatus,fingerprintStatus=excluded.fingerprintStatus,screenStatus=excluded.screenStatus,batteryHealth=excluded.batteryHealth,notes=excluded.notes,imageUri=excluded.imageUri,updatedAt=excluded.updatedAt`:
  `UPDATE products SET brand=?,model=?,capacity=?,color=?,barcode=?,quantity=?,status=?,simStatus=?,fingerprintStatus=?,screenStatus=?,batteryHealth=?,notes=?,imageUri=?,updatedAt=? WHERE id=?`;
  if(upsert) await db.runAsync(sql,p.id,p.brand,p.model,p.capacity,p.color,p.barcode,p.quantity,p.status,p.simStatus,p.fingerprintStatus,p.screenStatus,p.batteryHealth,p.notes,p.imageUri,p.updatedAt);
  else await db.runAsync(sql,p.brand,p.model,p.capacity,p.color,p.barcode,p.quantity,p.status,p.simStatus,p.fingerprintStatus,p.screenStatus,p.batteryHealth,p.notes,p.imageUri,p.updatedAt,p.id);
}
export async function deleteProduct(db:SQLiteDatabase,id:string){await db.runAsync('DELETE FROM products WHERE id=?',id);}
