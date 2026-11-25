import Icon from '../components/Icon.jsx'
import { confetti } from '../celebrate.js'
import { useState } from 'react'
import { dateStr, daysThisWeek, weekStreak, monthGrid } from '../logic/progress.js'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

// My Progress: month calendar – tap a day to mark that you practiced.
export default function MyProgress({ practiceDays, setPracticeDays, weekGoal, setWeekGoal, goBack }) {
  const today = new Date()
  const todayStr = dateStr(today)
  const [view, setView] = useState({ year: today.getFullYear(), month: today.getMonth() })

  const week = daysThisWeek(practiceDays)
  const streak = weekStreak(practiceDays, weekGoal)
  const percent = weekGoal > 0 ? Math.min(100, Math.round((week / weekGoal) * 100)) : 0
  const cells = monthGrid(view.year, view.month)
  const monthName = new Date(view.year, view.month, 1).toLocaleString('en', { month: 'long', year: 'numeric' })
  const practicedThisMonth = cells.filter((d) => d && practiceDays.includes(dateStr(d))).length

  function toggleDay(d) {
    const s = dateStr(d)
    if (s > todayStr) return // can't mark future days
    if (s === todayStr && !practiceDays.includes(s)) confetti()
    setPracticeDays(practiceDays.includes(s) ? practiceDays.filter((x) => x !== s) : [...practiceDays, s])
  }

  function moveMonth(step) {
    const d = new Date(view.year, view.month + step, 1)
    setView({ year: d.getFullYear(), month: d.getMonth() })
  }

  return (
    <div className="page">
      <button className="back" onClick={goBack}>← Back</button>
      <h2>My Progress</h2>

      <div className="stats">
        <div className="stat">
          <span className="stat-num"><Icon name="flame" size={24} fill /> {streak}</span>
          <span className="muted">{streak === 1 ? 'week' : 'weeks'} in a row (goal reached)</span>
        </div>
        <div className="stat">
          <span className="stat-num">{week} / {weekGoal}</span>
          <span className="muted">days this week</span>
        </div>
      </div>

      <div className="progress-bar"><div className="progress-fill" style={{ width: percent + '%' }} /></div>
      <label className="row muted">
        Weekly goal:
        <input
          className="num-input"
          type="number"
          min="1"
          max="7"
          value={weekGoal}
          onChange={(e) => setWeekGoal(Math.max(1, Math.min(7, Number(e.target.value))))}
        />
        days a week {percent >= 100 && '· Goal reached!'}
      </label>

      <div className="cal-header">
        <button className="cal-nav" onClick={() => moveMonth(-1)}>‹</button>
        <b>{monthName}</b>
        <button className="cal-nav" onClick={() => moveMonth(1)}>›</button>
      </div>

      <div className="calendar">
        {WEEKDAYS.map((w) => <span key={w} className="cal-weekday">{w}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={'e' + i} />
          const s = dateStr(d)
          const classes = ['cal-day']
          if (practiceDays.includes(s)) classes.push('done')
          if (s === todayStr) classes.push('today')
          if (s > todayStr) classes.push('future')
          return (
            <button key={s} className={classes.join(' ')} onClick={() => toggleDay(d)} disabled={s > todayStr}>
              {d.getDate()}
            </button>
          )
        })}
      </div>
      <p className="muted">Tap a day you practiced · {practicedThisMonth} days this month</p>
    </div>
  )
}
