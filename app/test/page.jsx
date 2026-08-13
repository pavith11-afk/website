'use client'

import { supabase } from '../../lib/supabase'

export default function TestPage() {
  async function testSupabase() {
    const { data, error } = await supabase.auth.getSession()

    console.log('SUPABASE SESSION:', data)
    console.error('SUPABASE AUTH ERROR:', error)
  }

  return (
    <main style={{ padding: '40px' }}>
      <h1>Supabase Authentication Test</h1>

      <button onClick={testSupabase}>
        Test Supabase Auth
      </button>
    </main>
  )
}