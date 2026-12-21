// Filtering only changes which rows are visible. Published ranks stay fixed.
(() => {
  const find = document.getElementById('find')
  const category = document.getElementById('category')
  const matches = document.getElementById('matches')
  const fold = s => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
  const rows = Array.from(document.querySelectorAll('tbody tr'), row => ({
    row, name: fold(row.querySelector('th a').textContent), code: fold(row.id),
    group: row.querySelector('summary')?.textContent
  }))
  function filter() {
    const q = fold(find.value)
    const exactCode = q.length === 3 && rows.some(r => r.code === q)
    let count = 0
    for (const {row,name,code,group} of rows) {
      const hit = exactCode ? code === q : name.includes(q) || code.startsWith(q)
      row.hidden = !hit || !!category?.value && category.value !== group
      if (!row.hidden) count++
    }
    matches.textContent = count ? count+' of '+rows.length+' shown' : 'No matches. Try another name or clear the filters.'
  }
  function reset() {
    find.value = ''
    if (category) category.value = ''
    filter()
  }
  function reveal() {
    const row = document.getElementById(location.hash.slice(1))
    if (row?.tagName === 'TR') {
      if (row.hidden) reset()
      row.scrollIntoView({block:'center'})
    }
  }
  find.addEventListener('input',filter)
  category?.addEventListener('change',filter)
  document.getElementById('reset').addEventListener('click',() => { reset(); find.focus() })
  document.getElementById('lookup').hidden = false
  window.addEventListener('hashchange',reveal)
  window.addEventListener('pageshow',filter)
  filter()
  reveal()
})()
