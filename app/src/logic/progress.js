// Practice tracking: which days you practiced, weekly count and streak.
// practiceDays is a list of dates like ["2026-11-14", "2026-11-15"].

// Date as "YYYY-MM-DD" in the user's local time.
export function dateStr(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

// The week starts on Sunday (Israeli week).
export function weekStart(today = new Date()) {
  const d = new Date(today)
  d.setDate(d.getDate() - d.getDay()) // getDay(): Sunday = 0
  return dateStr(d)
}

// How many days I practiced this week (Sunday until today).
export function daysThisWeek(practiceDays, today = new Date()) {
  const start = weekStart(today)
  const end = dateStr(today)
  return practiceDays.filter((d) => d >= start && d <= end).length
}

// Streak = days in a row with practice, ending today
// (or yesterday – the streak isn't broken until today is over).
export function streakDays(practiceDays, today = new Date()) {
  const days = new Set(practiceDays)
  const d = new Date(today)
  if (!days.has(dateStr(d))) d.setDate(d.getDate() - 1)
  let count = 0
  while (days.has(dateStr(d))) {
    count++
    d.setDate(d.getDate() - 1)
  }
  return count
}

// Week streak = weeks in a row where I reached my weekly goal (days per week).
// The current week counts only once the goal is reached – until then
// it doesn't break the streak (the week isn't over yet).
export function weekStreak(practiceDays, weekGoal, today = new Date()) {
  const daysInWeek = (sunday) => {
    const start = dateStr(sunday)
    const end = new Date(sunday)
    end.setDate(end.getDate() + 6)
    return practiceDays.filter((d) => d >= start && d <= dateStr(end)).length
  }
  const sunday = new Date(today)
  sunday.setDate(sunday.getDate() - sunday.getDay())

  let count = 0
  if (daysInWeek(sunday) >= weekGoal) count++ // this week, if goal already reached
  sunday.setDate(sunday.getDate() - 7)
  while (daysInWeek(sunday) >= weekGoal) {
    count++
    sunday.setDate(sunday.getDate() - 7)
  }
  return count
}

// All the boxes of a month calendar: empty boxes (null) before day 1,
// so the 1st falls under the right weekday (Sunday first).
export function monthGrid(year, month) {
  const first = new Date(year, month, 1)
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells = Array(first.getDay()).fill(null)
  for (let day = 1; day <= daysInMonth; day++) cells.push(new Date(year, month, day))
  return cells
}
