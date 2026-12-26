import { test, expect } from 'vitest'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import App, { routes } from '../src/App'
for (const path of routes)
  test('renders ' + path, () => {
    const html = renderToString(
      <MemoryRouter initialEntries={[path.replace(':id', 'PA-001')]}>
        <App />
      </MemoryRouter>,
    )
    expect(html).toContain('<h1')
    expect(html).not.toContain('Page not found')
  })
