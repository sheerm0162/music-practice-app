import Icon from './Icon.jsx'

// The two quizzes for fun: on My Chords and Practice (#107). from = where Back goes
export default function QuizPair({ goTo, from }) {
  return (
    <div className="quiz-pair">
      <button className="color-card violet card-btn" onClick={() => goTo('quiz', 'fun-see', from)}>
        <span className="quiz-name"><Icon name="eye" size={20} /> <b>See quiz</b></span>
        <span>Name the chord you see</span>
      </button>
      <button className="color-card teal card-btn" onClick={() => goTo('quiz', 'fun-hear', from)}>
        <span className="quiz-name"><Icon name="sound" size={20} /> <b>Listen quiz</b></span>
        <span>Name the chord you hear</span>
      </button>
    </div>
  )
}
