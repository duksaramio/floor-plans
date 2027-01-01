import { beforeEach, expect, test } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createAgent } from '@ui-sdk/react/agent'
import App from './App'
import { STORAGE_KEY } from './state/floorplan-reducer'

let approve = false
const agent = createAgent({
  allow: (step) => !step.confirm || approve,
})

beforeEach(() => {
  localStorage.removeItem(STORAGE_KEY)
  approve = false
})

test('renders default 4-Bedroom Ranch plan with room schedule and inserts symbols', async () => {
  const user = userEvent.setup()
  render(<App />)

  expect(screen.getAllByText('Master Bedroom').length).toBeGreaterThan(0)
  expect(screen.getAllByText('Kitchen').length).toBeGreaterThan(0)
  expect(screen.getAllByText('Great Room').length).toBeGreaterThan(0)
  expect(screen.getAllByText('2-Car Garage').length).toBeGreaterThan(0)

  const bathtubBtn = screen.getByRole('button', { name: 'Bathtub' })
  await user.click(bathtubBtn)
  expect(screen.getByLabelText<HTMLInputElement>('Fixture label').value).toBe('Bathtub')
})

test('switches units, adds a floor page, and clears/undoes safely', async () => {
  const user = userEvent.setup()
  render(<App />)

  const metricBtn = screen.getByRole('radio', { name: 'm' })
  await user.click(metricBtn)
  expect(screen.getAllByText(/m²/).length).toBeGreaterThan(0)

  await user.click(screen.getByRole('button', { name: 'Add floor page' }))
  expect(screen.getByRole('tab', { name: 'Page 2' })).toBeTruthy()

  await user.click(screen.getByRole('tab', { name: 'Page 1' }))
  await user.click(screen.getByRole('button', { name: 'Clear canvas' }))
  await user.click(screen.getByRole('button', { name: 'Keep plan' }))
  expect(screen.getAllByText('Master Bedroom').length).toBeGreaterThan(0)

  await user.click(screen.getByRole('button', { name: 'Clear canvas' }))
  await user.click(screen.getByRole('button', { name: 'Erase floor plan' }))
  expect(screen.queryByText('Master Bedroom')).toBeNull()

  await user.click(screen.getByRole('button', { name: 'Undo action' }))
  expect(screen.getAllByText('Master Bedroom').length).toBeGreaterThan(0)
})

test('loads Blank Architectural Sheet from Templates dialog', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.click(screen.getByRole('button', { name: 'Templates' }))
  await user.click(screen.getByRole('button', { name: /Use Blank Architectural Sheet/ }))
  expect(screen.getByLabelText<HTMLInputElement>('Plan title').value).toBe('Untitled Floor Plan')
  expect(screen.queryByText('Master Bedroom')).toBeNull()
})

test('an agent can discover and operate key controls and respects confirmation gate', async () => {
  render(<App />)

  const components = agent
    .snapshot()
    .filter(
      (entry) =>
        !entry.offPage &&
        entry.component !== 'more' &&
        entry.component !== 'closed',
    )

  for (const entry of components) {
    expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy()
  }

  const labels = components.map((entry) => entry.label)
  for (const expectedLabel of [
    'Plan title',
    'Measurement units',
    'Drawing tools',
    'Show grid',
    'Show rulers',
    'Snap to grid',
    'Show dimensions',
    'Search symbols',
    'Clear canvas',
  ]) {
    expect(labels, `${expectedLabel} is missing from snapshot`).toContain(expectedLabel)
  }

  const actResult = await agent.act({
    steps: [
      { ref: 'Plan title', action: 'setValue', args: ['Custom Ranch'] },
      { ref: 'Measurement units', action: 'setValue', args: ['m'] },
      { ref: 'Show grid', action: 'setPressed', args: [false] },
      { ref: 'Search symbols', action: 'setValue', args: ['Sofa'] },
    ],
  })
  expect(actResult.ok, actResult.error?.message).toBe(true)
  expect(screen.getByLabelText<HTMLInputElement>('Plan title').value).toBe('Custom Ranch')

  const clearStep = {
    steps: [
      { ref: 'Clear canvas', action: 'press', args: ['Erase floor plan'] },
    ],
  }

  expect((await agent.act(clearStep)).ok).toBe(false)
  expect(screen.getAllByText('Master Bedroom').length).toBeGreaterThan(0)

  approve = true
  expect((await agent.act(clearStep)).ok).toBe(true)
  expect(screen.queryByText('Master Bedroom')).toBeNull()
})
