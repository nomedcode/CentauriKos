import { useEffect, useState } from 'react'
import { Autocomplete, TextField } from '@mui/material'
import { api } from '../api'

const SUGGESTIONS = 10
const DEBOUNCE_MS = 300

// City picker that searches the server as you type (there can be many cities, so they are never all loaded).
// `value` is a city name or ''. Free text only counts when it matches a suggested city.
// `bare` renders a borderless standard input (for the home search bar).
export default function CityField({ value, onChange, label, placeholder = 'Semua kota', bare = false }) {
  const [input, setInput] = useState(value || '')
  const [options, setOptions] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => { setInput(value || '') }, [value])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    const timer = setTimeout(() => {
      api('properties/cities', { params: { q: input.trim(), limit: SUGGESTIONS } })
        .then((cities) => !cancelled && setOptions(cities.map((c) => c.city)))
        .catch(() => !cancelled && setOptions([]))
        .finally(() => !cancelled && setLoading(false))
    }, DEBOUNCE_MS)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [input])

  const commitTyped = () => {
    const typed = input.trim()
    if (typed === (value || '')) return
    if (typed === '') return onChange('')
    const match = options.find((city) => city.toLowerCase() === typed.toLowerCase())
    if (match) onChange(match)
    else setInput(value || '')
  }

  return (
    <Autocomplete
      freeSolo
      options={options}
      value={value || null}
      inputValue={input}
      loading={loading}
      loadingText="Memuat..."
      noOptionsText="Kota tidak ditemukan"
      filterOptions={(list) => list}
      onInputChange={(_, text, reason) => reason !== 'reset' && setInput(text)}
      onChange={(_, city, reason) => (reason === 'createOption' ? commitTyped() : onChange(city || ''))}
      onBlur={commitTyped}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          placeholder={placeholder}
          variant={bare ? 'standard' : 'outlined'}
          slotProps={{ ...params.slotProps, input: { ...params.slotProps.input, ...(bare && { disableUnderline: true }) } }}
        />
      )}
    />
  )
}
