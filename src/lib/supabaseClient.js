import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL; // Variable de entorno para la URL de Supabase
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY; // Variable de entorno para la clave anónima de Supabase

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY en el archivo .env');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey); // Crear el cliente de Supabase con las variables de entorno