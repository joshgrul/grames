import { useMemo, useState } from "react";
import Twemoji from "react-twemoji";
import { useTimer } from 'react-timer-hook';
type Flag = {name:string,flag:string}

const TIME_SECONDS = 8
const flags = [
  { name: "United States", flag: "🇺🇸" },
  { name: "Canada", flag: "🇨🇦" },
  { name: "Mexico", flag: "🇲🇽" },
  { name: "Brazil", flag: "🇧🇷" },
  { name: "United Kingdom", flag: "🇬🇧" },
  { name: "Germany", flag: "🇩🇪" },
  { name: "France", flag: "🇫🇷" },
  { name: "Italy", flag: "🇮🇹" },
  { name: "Spain", flag: "🇪🇸" },
  { name: "Australia", flag: "🇦🇺" },
  { name: "Japan", flag: "🇯🇵" },
  { name: "China", flag: "🇨🇳" },
  { name: "South Korea", flag: "🇰🇷" },
  { name: "India", flag: "🇮🇳" },
  { name: "Russia", flag: "🇷🇺" },
  { name: "South Africa", flag: "🇿🇦" },
  { name: "Argentina", flag: "🇦🇷" },
  { name: "Colombia", flag: "🇨🇴" },
  { name: "Chile", flag: "🇨🇱" },
  { name: "Sweden", flag: "🇸🇪" },
  { name: "Norway", flag: "🇳🇴" },
  { name: "Finland", flag: "🇫🇮" },
  { name: "Denmark", flag: "🇩🇰" },
  { name: "Netherlands", flag: "🇳🇱" },
  { name: "Belgium", flag: "🇧🇪" },
  { name: "Switzerland", flag: "🇨🇭" },
  { name: "Portugal", flag: "🇵🇹" },
  { name: "Ireland", flag: "🇮🇪" },
  { name: "New Zealand", flag: "🇳🇿" },
  { name: "Greece", flag: "🇬🇷" },
  { name: "Turkey", flag: "🇹🇷" },
  { name: "Poland", flag: "🇵🇱" },
  { name: "Ukraine", flag: "🇺🇦" },
  { name: "Saudi Arabia", flag: "🇸🇦" },
  { name: "United Arab Emirates", flag: "🇦🇪" },
  { name: "Egypt", flag: "🇪🇬" },
  { name: "Nigeria", flag: "🇳🇬" },
  { name: "Kenya", flag: "🇰🇪" },
  { name: "Vietnam", flag: "🇻🇳" },
  { name: "Thailand", flag: "🇹🇭" },
  { name: "Philippines", flag: "🇵🇭" },
  { name: "Indonesia", flag: "🇮🇩" },
  { name: "Malaysia", flag: "🇲🇾" },
  { name: "Singapore", flag: "🇸🇬" },
  { name: "Israel", flag: "🇮🇱" },
  { name: "Pakistan", flag: "🇵🇰" },
  { name: "Bangladesh", flag: "🇧🇩" },
  { name: "Peru", flag: "🇵🇪" },
  { name: "Venezuela", flag: "🇻🇪" },
  { name: "Morocco", flag: "🇲🇦" },
  { name: "Algeria", flag: "🇩🇿" },
  { name: "Tunisia", flag: "🇹🇳" },
  { name: "Ethiopia", flag: "🇪🇹" },
  { name: "Ghana", flag: "🇬🇭" },
  { name: "Ivory Coast", flag: "🇨🇮" },
  { name: "Senegal", flag: "🇸🇳" },
  { name: "Angola", flag: "🇦🇴" },
  { name: "Democratic Republic of the Congo", flag: "🇨🇩" },
  { name: "Kazakhstan", flag: "🇰🇿" },
  { name: "Uzbekistan", flag: "🇺🇿" },
  { name: "Qatar", flag: "🇶🇦" },
  { name: "Kuwait", flag: "🇰🇼" },
  { name: "Oman", flag: "🇴🇲" },
  { name: "Iraq", flag: "🇮🇶" },
  { name: "Iran", flag: "🇮🇷" },
  { name: "Syria", flag: "🇸🇾" },
  { name: "Lebanon", flag: "🇱🇧" },
  { name: "Jordan", flag: "🇯🇴" },
  { name: "Nepal", flag: "🇳🇵" },
  { name: "Sri Lanka", flag: "🇱🇰" },
  { name: "Afghanistan", flag: "🇦🇫" },
  { name: "Mongolia", flag: "🇲🇳" },
  { name: "Cambodia", flag: "🇰🇭" },
  { name: "Laos", flag: "🇱🇦" },
  { name: "Myanmar", flag: "🇲🇲" },
  { name: "North Korea", flag: "🇰🇵" },
  { name: "Costa Rica", flag: "🇨🇷" },
  { name: "Panama", flag: "🇵🇦" },
  { name: "Cuba", flag: "🇨🇺" },
  { name: "Dominican Republic", flag: "🇩🇴" },
  { name: "Haiti", flag: "🇭🇹" },
  { name: "Jamaica", flag: "🇯🇲" },
  { name: "Ecuador", flag: "🇪🇨" },
  { name: "Bolivia", flag: "🇧🇴" },
  { name: "Paraguay", flag: "🇵🇾" },
  { name: "Uruguay", flag: "🇺🇾" },
  { name: "Iceland", flag: "🇮🇸" },
  { name: "Czech Republic", flag: "🇨🇿" },
  { name: "Austria", flag: "🇦🇹" },
  { name: "Hungary", flag: "🇭🇺" },
  { name: "Romania", flag: "🇷🇴" },
  { name: "Bulgaria", flag: "🇧🇬" },
  { name: "Croatia", flag: "🇭🇷" },
  { name: "Slovenia", flag: "🇸🇮" },
  { name: "Slovakia", flag: "🇸🇰" },
  { name: "Lithuania", flag: "🇱🇹" },
  { name: "Latvia", flag: "🇱🇻" },
  { name: "Estonia", flag: "🇪🇪" },
  { name: "Belarus", flag: "🇧🇾" },
  { name: "Georgia", flag: "🇬🇪" },
  { name: "Armenia", flag: "🇦🇲" },
  { name: "Azerbaijan", flag: "🇦🇿" },
];


export default function FlagGame() {
  const [flag, setFlag] = useState(()=>chooseFlag())
  const [answers, setAnswers] = useState(()=>answerPicker(flag))
  //var isGameWon = "False"
  const [result, setResult] = useState<"guessing" | "correct" | "incorrect" | "outoftime">("guessing");
  const [guesses, setGuesses] = useState(0)
  const [completed, setCompleted] = useState(0)
  const [expire, setExpire] = useState(()=>calculateTime())

  function calculateTime() {
    const time = new Date();
    time.setSeconds(time.getSeconds() + TIME_SECONDS); 
    return time
  }

  const {
    milliseconds,
    isRunning,
    totalMilliseconds,
    pause,
    resume,
    restart,
  } = useTimer({
    expiryTimestamp: expire, autoStart: true, interval: 20, onExpire: () => {
      setResult("outoftime");
      pause();
      setTimeout(() => {
        nextFlag();
      }, 2000);
    }

  });

  function chooseFlag() {
    const randomIndex = Math.floor(Math.random() * flags.length);
    return flags[randomIndex]
  }

  function nextFlag() {
    const newFlag = chooseFlag();
    setFlag(newFlag);
    setAnswers(answerPicker(newFlag));
    setResult("guessing");
    //setGuesses(0);
    restart(calculateTime(),true);
  }

  function handleClick(response: any) {
    if (result != "guessing" && result != "incorrect") return;
    if (response.name === flag.name) {
      setResult("correct");
      pause();
      setTimeout(() => {
        nextFlag();
        setCompleted(completed + 1);
      }, 1000);
    }
    else {
      setResult("incorrect");
      setGuesses(guesses + 1);
    }
  }


  function shuffleArray<T>(array:T[]) {
    for (var i = array.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = array[i];
      array[i] = array[j];
      array[j] = temp;
    }
    return array
  }
  function answerPicker(flag:Flag) {
    const flagsWithoutAnswer = Array.from(flags);
    const index = flags.indexOf(flag);
    flagsWithoutAnswer.splice(index,1);
    const randomIndex1 = Math.floor(Math.random() * flagsWithoutAnswer.length);
    const randomIndex2 = Math.floor(Math.random() * flagsWithoutAnswer.length);
    const randomIndex3 = Math.floor(Math.random() * flagsWithoutAnswer.length);
    const randFlags:Flag[] = [
      flag,
      flagsWithoutAnswer[randomIndex1],
      flagsWithoutAnswer[randomIndex2],
      flagsWithoutAnswer[randomIndex3]
    ]
    return shuffleArray(randFlags)

  }

  return (<div>
    <div className="difFooter">Points: {completed}   -   Incorrect Guesses: {guesses}</div>
    <div id="myProgress">
      <div id="myBar" style={{ width: `${(1 - (totalMilliseconds / (TIME_SECONDS * 1000))) * 100}%` }}></div>
    </div>
    <div className="FlagQ">
      What country is this flag?
    </div>
    <div className="FlagQ2"><Twemoji options={{ ext: ".svg", folder: "svg", className: "flagEmoji" }}>{flag.flag}</Twemoji></div>
    <div className="winDisplay">
      {result == "correct" && <h2 className="correct">Correct!</h2>}
      {result == "incorrect" && <h2 className="incorrect">Not quite</h2>}
      {result == "outoftime" && <h2 className="incorrect">You ran out of time!</h2>}
    </div>
    <div className="buttonDiv">
      <button className="flagButton" onClick={() => handleClick(answers[0])}>{answers[0].name}</button>
      <button className="flagButton" onClick={() => handleClick(answers[1])}>{answers[1].name}</button>
      <button className="flagButton" onClick={() => handleClick(answers[2])}>{answers[2].name}</button>
      <button className="flagButton" onClick={() => handleClick(answers[3])}>{answers[3].name}</button>
    </div>
  </div>
  )

}