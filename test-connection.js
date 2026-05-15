<<<<<<< HEAD
import { supabase } from './lib/supabaseClient.js';

async function testConnection() {
  try {
    console.log('Testing Supabase connection...');

    // Test basic connection by getting the current user (should be null for anon)
    const { data, error } = await supabase.auth.getUser();

    if (error) {
      console.error('Connection error:', error);
      return false;
    }

    console.log('Connection successful!');
    console.log('User data:', data);

    // Test database connection by trying to select from a table
    // Since we don't know the exact table names, let's try a simple query
    const { data: testData, error: dbError } = await supabase
      .from('warehouses')
      .select('*')
      .limit(1);

    if (dbError) {
      console.error('Database query error:', dbError);
      return false;
    }

    console.log('Database query successful!');
    console.log('Sample data:', testData);

    return true;
  } catch (err) {
    console.error('Unexpected error:', err);
    return false;
  }
}

=======
import { supabase } from './lib/supabaseClient.js';

async function testConnection() {
  try {
    console.log('Testing Supabase connection...');

    // Test basic connection by getting the current user (should be null for anon)
    const { data, error } = await supabase.auth.getUser();

    if (error) {
      console.error('Connection error:', error);
      return false;
    }

    console.log('Connection successful!');
    console.log('User data:', data);

    // Test database connection by trying to select from a table
    // Since we don't know the exact table names, let's try a simple query
    const { data: testData, error: dbError } = await supabase
      .from('warehouses')
      .select('*')
      .limit(1);

    if (dbError) {
      console.error('Database query error:', dbError);
      return false;
    }

    console.log('Database query successful!');
    console.log('Sample data:', testData);

    return true;
  } catch (err) {
    console.error('Unexpected error:', err);
    return false;
  }
}

>>>>>>> a623ea677b0e5efd6af6a441798d4d174c7f9d40
testConnection();