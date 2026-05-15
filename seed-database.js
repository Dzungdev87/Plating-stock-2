<<<<<<< HEAD
import { readFileSync } from 'fs';
import { createClient } from '@supabase/supabase-js';

// Load environment variables from .env.local
const envContent = readFileSync('.env.local', 'utf8');
const envVars = {};
envContent.split('\n').forEach(line => {
  const [key, value] = line.split('=');
  if (key && value) {
    envVars[key.trim()] = value.trim();
  }
});

const supabaseUrl = envVars.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false,
    detectSessionInUrl: false
  }
});

async function seedDatabase() {
  try {
    console.log('Seeding database...');

    // Seed warehouses
    const warehouses = [
      { name: 'Kho A', code: 'WH-A' },
      { name: 'Kho B', code: 'WH-B' },
      { name: 'Kho C', code: 'WH-C' },
      { name: 'Kho D', code: 'WH-D' }
    ];

    console.log('Inserting warehouses...');
    const { data: warehouseData, error: warehouseError } = await supabase
      .from('warehouses')
      .insert(warehouses)
      .select();

    if (warehouseError) throw warehouseError;
    console.log('Warehouses inserted:', warehouseData);

    // Seed models
    const models = [
      {
        name: 'Model A',
        sku: 'MOD-A-001',
        description: 'Model A description',
        attributes: { color: 'Blue', size: 'M', material: 'Steel' }
      },
      {
        name: 'Model B',
        sku: 'MOD-B-001',
        description: 'Model B description',
        attributes: { color: 'Red', size: 'L', material: 'Aluminum' }
      },
      {
        name: 'Model C',
        sku: 'MOD-C-001',
        description: 'Model C description',
        attributes: { color: 'Green', size: 'S', material: 'Plastic' }
      }
    ];

    console.log('Inserting models...');
    const { data: modelData, error: modelError } = await supabase
      .from('models')
      .insert(models)
      .select();

    if (modelError) throw modelError;
    console.log('Models inserted:', modelData);

    // Seed initial stock
    const stocks = [
      // Kho A
      { warehouse_id: warehouseData[0].id, model_id: modelData[0].id, quantity: 120 },
      { warehouse_id: warehouseData[0].id, model_id: modelData[1].id, quantity: 90 },
      { warehouse_id: warehouseData[0].id, model_id: modelData[2].id, quantity: 60 },
      // Kho B
      { warehouse_id: warehouseData[1].id, model_id: modelData[0].id, quantity: 140 },
      { warehouse_id: warehouseData[1].id, model_id: modelData[1].id, quantity: 120 },
      { warehouse_id: warehouseData[1].id, model_id: modelData[2].id, quantity: 75 },
      // Kho C
      { warehouse_id: warehouseData[2].id, model_id: modelData[0].id, quantity: 100 },
      { warehouse_id: warehouseData[2].id, model_id: modelData[1].id, quantity: 95 },
      { warehouse_id: warehouseData[2].id, model_id: modelData[2].id, quantity: 70 },
      // Kho D
      { warehouse_id: warehouseData[3].id, model_id: modelData[0].id, quantity: 110 },
      { warehouse_id: warehouseData[3].id, model_id: modelData[1].id, quantity: 85 },
      { warehouse_id: warehouseData[3].id, model_id: modelData[2].id, quantity: 80 }
    ];

    console.log('Inserting stocks...');
    const { data: stockData, error: stockError } = await supabase
      .from('stocks')
      .insert(stocks)
      .select();

    if (stockError) throw stockError;
    console.log('Stocks inserted:', stockData);

    console.log('Database seeded successfully!');

  } catch (error) {
    console.error('Error seeding database:', error);
  }
}

=======
import { readFileSync } from 'fs';
import { createClient } from '@supabase/supabase-js';

// Load environment variables from .env.local
const envContent = readFileSync('.env.local', 'utf8');
const envVars = {};
envContent.split('\n').forEach(line => {
  const [key, value] = line.split('=');
  if (key && value) {
    envVars[key.trim()] = value.trim();
  }
});

const supabaseUrl = envVars.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false,
    detectSessionInUrl: false
  }
});

async function seedDatabase() {
  try {
    console.log('Seeding database...');

    // Seed warehouses
    const warehouses = [
      { name: 'Kho A', code: 'WH-A' },
      { name: 'Kho B', code: 'WH-B' },
      { name: 'Kho C', code: 'WH-C' },
      { name: 'Kho D', code: 'WH-D' }
    ];

    console.log('Inserting warehouses...');
    const { data: warehouseData, error: warehouseError } = await supabase
      .from('warehouses')
      .insert(warehouses)
      .select();

    if (warehouseError) throw warehouseError;
    console.log('Warehouses inserted:', warehouseData);

    // Seed models
    const models = [
      {
        name: 'Model A',
        sku: 'MOD-A-001',
        description: 'Model A description',
        attributes: { color: 'Blue', size: 'M', material: 'Steel' }
      },
      {
        name: 'Model B',
        sku: 'MOD-B-001',
        description: 'Model B description',
        attributes: { color: 'Red', size: 'L', material: 'Aluminum' }
      },
      {
        name: 'Model C',
        sku: 'MOD-C-001',
        description: 'Model C description',
        attributes: { color: 'Green', size: 'S', material: 'Plastic' }
      }
    ];

    console.log('Inserting models...');
    const { data: modelData, error: modelError } = await supabase
      .from('models')
      .insert(models)
      .select();

    if (modelError) throw modelError;
    console.log('Models inserted:', modelData);

    // Seed initial stock
    const stocks = [
      // Kho A
      { warehouse_id: warehouseData[0].id, model_id: modelData[0].id, quantity: 120 },
      { warehouse_id: warehouseData[0].id, model_id: modelData[1].id, quantity: 90 },
      { warehouse_id: warehouseData[0].id, model_id: modelData[2].id, quantity: 60 },
      // Kho B
      { warehouse_id: warehouseData[1].id, model_id: modelData[0].id, quantity: 140 },
      { warehouse_id: warehouseData[1].id, model_id: modelData[1].id, quantity: 120 },
      { warehouse_id: warehouseData[1].id, model_id: modelData[2].id, quantity: 75 },
      // Kho C
      { warehouse_id: warehouseData[2].id, model_id: modelData[0].id, quantity: 100 },
      { warehouse_id: warehouseData[2].id, model_id: modelData[1].id, quantity: 95 },
      { warehouse_id: warehouseData[2].id, model_id: modelData[2].id, quantity: 70 },
      // Kho D
      { warehouse_id: warehouseData[3].id, model_id: modelData[0].id, quantity: 110 },
      { warehouse_id: warehouseData[3].id, model_id: modelData[1].id, quantity: 85 },
      { warehouse_id: warehouseData[3].id, model_id: modelData[2].id, quantity: 80 }
    ];

    console.log('Inserting stocks...');
    const { data: stockData, error: stockError } = await supabase
      .from('stocks')
      .insert(stocks)
      .select();

    if (stockError) throw stockError;
    console.log('Stocks inserted:', stockData);

    console.log('Database seeded successfully!');

  } catch (error) {
    console.error('Error seeding database:', error);
  }
}

>>>>>>> a623ea677b0e5efd6af6a441798d4d174c7f9d40
seedDatabase();