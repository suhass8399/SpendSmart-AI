import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { StoreProvider } from './context/Store'
import App from './App'
const go = path => render(<MemoryRouter initialEntries={[path]}><StoreProvider><App /></StoreProvider></MemoryRouter>)
const num = el => Number(el.textContent.replace(/[^\d-]/g, ''))
beforeEach(() => localStorage.clear())

test('existing pages still render', () => {
  go('/'); expect(screen.getByText('Your month at a glance')).toBeInTheDocument()
})
test('transactions page still renders and filters', async () => {
  go('/transactions'); const u = userEvent.setup()
  await u.type(screen.getByPlaceholderText('Search transactions'), 'zzzz')
  expect(screen.getByText(/No transactions match/)).toBeInTheDocument()
})
test('sidebar links reach both new pages', async () => {
  go('/'); const u = userEvent.setup()
  await u.click(screen.getAllByText('Budget Manager')[0]); expect(screen.getByText('Category limits')).toBeInTheDocument()
  await u.click(screen.getAllByText('Safe to Spend')[0]); expect(screen.getByText('Where your balance goes')).toBeInTheDocument()
})
test('safe-to-spend updates live and validates', async () => {
  go('/safe-to-spend'); const u = userEvent.setup(), sv = screen.getByLabelText('Savings commitment')
  const before = num(screen.getByTestId('safe-amount'))
  await u.clear(sv); await u.type(sv, '30000')
  expect(num(screen.getByTestId('safe-amount'))).toBe(before - 10000)
  await u.clear(sv); await u.type(sv, 'abc')
  expect(screen.getByRole('alert')).toHaveTextContent('numbers only')
  expect(JSON.parse(localStorage.getItem('ss_settings')).savings).toBe(30000) // invalid input never overwrites the last valid value
})
test('budget: validation, save, persistence, warnings', async () => {
  go('/budget'); const u = userEvent.setup()
  await u.click(screen.getByText('Create budget'))
  const rent = screen.getByLabelText('Rent limit'), total = screen.getByPlaceholderText('60000')
  await u.clear(total); await u.type(total, '50000'); await u.type(rent, '90000')
  expect(screen.getByRole('alert')).toHaveTextContent('more than the total budget')
  expect(screen.getByText('Save budget')).toBeDisabled()
  await u.clear(rent); await u.type(rent, '20000')
  await u.click(screen.getByText('Save budget'))
  expect(screen.getByText(/Budget saved for/)).toBeInTheDocument()
  expect(JSON.parse(localStorage.getItem('ss_budgets'))[new Date().toISOString().slice(0, 7)].total).toBe(50000)
  expect(screen.getByText(/Rent is over its limit/)).toBeInTheDocument()
})
test('adding a transaction updates budget remaining', async () => {
  go('/budget'); const before = num(screen.getByTestId('remaining')), u = userEvent.setup()
  const { unmount } = { unmount() {} }
  localStorage.setItem('ss_tx', JSON.stringify([{ id: 'a', title: 'Test', cat: 'Food', amount: 1000, type: 'expense', date: new Date().toISOString().slice(0, 10) }]))
  document.body.innerHTML = ''; go('/budget')
  expect(num(screen.getByTestId('remaining'))).toBe(60000 - 1000)
})
