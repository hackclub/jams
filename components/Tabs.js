import { Children, isValidElement, useEffect, useId, useState } from 'react'
import { Box } from 'theme-ui'

// Clickable tabs for jams guides. Works for any set of options:
// operating systems, code languages, part choices, whatever.
//
// <Tabs>
// <Tab label="First option">
//
// markdown here
//
// </Tab>
// <Tab label="Second option">
//
// markdown here
//
// </Tab>
// </Tabs>
//
// Optional props (all plain strings, since jams MDX doesn't allow {...}):
//
//   group="name"     Every <Tabs> with the same group switches together, and
//                    the reader's choice is remembered on later pages.
//                    group="os" also auto-picks the reader's operating system
//                    on first visit (labels containing windows / mac / linux).
//   defaultTab="X"   The label that's open before the reader picks anything.
//                    Without it, the first tab is open.
//   title="X"        What screen readers announce for the row of tabs.

const STORAGE_PREFIX = 'jams-tabs:'
const SYNC_EVENT = 'jams-tabs-change'

function detectOS() {
  if (typeof navigator === 'undefined') return null
  const platform = (
    navigator.userAgentData?.platform ||
    navigator.platform ||
    navigator.userAgent ||
    ''
  ).toLowerCase()
  if (platform.includes('win')) return 'windows'
  if (platform.includes('mac')) return 'mac'
  if (platform.includes('linux') || platform.includes('x11')) return 'linux'
  return null
}

// Exact label match first, then one label containing the other, so "Mac"
// and "macOS (Homebrew)" count as the same choice in either direction.
function findLabel(labels, choice) {
  if (!choice) return -1
  const wanted = choice.toLowerCase()
  const lower = labels.map(label => label.toLowerCase())
  const exact = lower.indexOf(wanted)
  if (exact !== -1) return exact
  const contains = lower.findIndex(label => label.includes(wanted))
  if (contains !== -1) return contains
  return lower.findIndex(label => wanted.includes(label))
}

function readSaved(group) {
  try {
    return window.localStorage.getItem(STORAGE_PREFIX + group)
  } catch {
    return null
  }
}

function save(group, choice) {
  try {
    window.localStorage.setItem(STORAGE_PREFIX + group, choice)
  } catch {}
}

export function Tab({ children }) {
  return <>{children}</>
}

export default function Tabs({ children, group, defaultTab, title }) {
  const tabs = Children.toArray(children).filter(
    child => isValidElement(child) && child.props.label
  )
  const labels = tabs.map(tab => String(tab.props.label))
  const labelKey = labels.join('|')
  const startIndex = Math.max(findLabel(labels, defaultTab), 0)
  const [active, setActive] = useState(startIndex)
  const baseId = useId()

  useEffect(() => {
    if (!group) return

    const pick = choice => {
      const index = findLabel(labels, choice)
      if (index !== -1) setActive(index)
    }

    const saved = readSaved(group)
    if (saved) pick(saved)
    else if (group === 'os') pick(detectOS())

    const onSync = event => {
      if (event.detail.group === group) pick(event.detail.choice)
    }
    window.addEventListener(SYNC_EVENT, onSync)
    return () => window.removeEventListener(SYNC_EVENT, onSync)
    // labelKey stands in for labels, which is a new array every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group, labelKey])

  const choose = index => {
    setActive(index)
    if (!group) return
    const choice = labels[index]
    save(group, choice)
    window.dispatchEvent(
      new CustomEvent(SYNC_EVENT, { detail: { group, choice } })
    )
  }

  const onKeyDown = event => {
    const last = labels.length - 1
    let next = null
    if (event.key === 'ArrowRight') next = active === last ? 0 : active + 1
    if (event.key === 'ArrowLeft') next = active === 0 ? last : active - 1
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = last
    if (next === null) return
    event.preventDefault()
    choose(next)
    document.getElementById(`${baseId}-tab-${next}`)?.focus()
  }

  if (tabs.length === 0) return null

  return (
    <Box
      sx={{
        my: 3,
        border: '#e0e6ed 1px solid',
        borderRadius: '16px',
        overflow: 'hidden',
        backgroundColor: '#fff'
      }}>
      <Box
        role="tablist"
        aria-label={title || 'Options'}
        onKeyDown={onKeyDown}
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 2,
          p: 2,
          backgroundColor: 'snow',
          borderBottom: '#e0e6ed 1px solid'
        }}>
        {labels.map((label, index) => {
          const selected = index === active
          return (
            <Box
              as="button"
              type="button"
              key={label}
              role="tab"
              id={`${baseId}-tab-${index}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${index}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => choose(index)}
              sx={{
                appearance: 'none',
                border: 'none',
                cursor: 'pointer',
                fontFamily: 'inherit',
                fontSize: 1,
                fontWeight: 'bold',
                px: 3,
                py: 2,
                borderRadius: '999px',
                backgroundColor: selected ? 'primary' : 'transparent',
                color: selected ? 'white' : 'slate',
                transition: 'background-color 0.15s ease',
                '&:hover': {
                  backgroundColor: selected ? 'primary' : 'smoke'
                },
                '&:focus-visible': {
                  outline: '2px solid',
                  outlineColor: 'primary',
                  outlineOffset: '2px'
                }
              }}>
              {label}
            </Box>
          )
        })}
      </Box>
      {tabs.map((tab, index) => (
        <Box
          key={labels[index]}
          role="tabpanel"
          id={`${baseId}-panel-${index}`}
          aria-labelledby={`${baseId}-tab-${index}`}
          hidden={index !== active}
          sx={{
            display: index === active ? 'block' : 'none',
            px: 3,
            py: 2
          }}>
          {tab.props.children}
        </Box>
      ))}
    </Box>
  )
}
