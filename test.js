const { data, error } = await supabase.auth.getSession()
console.log(data, error)
