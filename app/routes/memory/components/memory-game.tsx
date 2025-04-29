import { useMemo, useState } from "react";
import Twemoji from "react-twemoji";

export default function Memory({ difficulty }: { difficulty: number }) {
  // 4x2
  //list of emojis
  //list of what's solved
  //list of what's flipped
  //win state
  const [pairs, setPairs] = useState(generatePairs(difficulty));
  const [li, setLi] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const isGameWon = useMemo(() => pairs.every((pair) => pair.isFlipped), [pairs])
  const [guesses,setGuesses] = useState(0)

  async function handleFlip(i: number) {
    if (loading) {
      return;
    }
    pairs[i].isFlipped = true;
    setPairs([...pairs]);

    if (li != null) {
      setLoading(true);
      if (pairs[i].emoji == pairs[li].emoji) {
        console.log("they match");
      } else {
        await new Promise((r) => setTimeout(r, 750));
        console.log("don't match bud");
        pairs[i].isFlipped = false;
        pairs[li].isFlipped = false;
        setPairs([...pairs]);
      }
      setLi(null);
      setLoading(false);
      setGuesses(guesses+1)
      return;
    }
    setLi(i);
  }

  function getDifficultyLabel(n: number) {
    if (n <= 3) return "Easy";
    if (n <= 6) return "Medium";
    return "Hard";
  }

  return (
    <div className="flex flex-col justify-center">
      <div className="difFooter">Difficulty: {getDifficultyLabel(difficulty)}          |            Guesses: {guesses}</div>
      <div className="cards-container">
        {isGameWon && (<>    <h1 className="winText">You Won <Twemoji>😐</Twemoji></h1>
          <img className="winConfetti" src="confetti.gif"></img></>)}



        {pairs.map((x, i) => (
          <div className="scene scene--card">
            <div
              className={`${x.isFlipped ? "is-flipped" : ""} card`}
              onClick={() => handleFlip(i)}
            >
              <div className="card__face card__face--front"><Twemoji>🤔</Twemoji></div>
              <div className="card__face card__face--back"><Twemoji>{x.emoji}</Twemoji></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

//8
const emojis = ["🍐", "🍉", "🍏", "🍎", "🍈", "🍍", "🍆", "🍌", "🥭", "🍋‍🟩", "🍇", "🍅", "🍋", "🥕"];

function generatePairs(numPairs: number) {
  const pairs = [];
  for (let i = 0; i < numPairs; i++) {
    pairs.push({ emoji: emojis[i], isFlipped: false });
    pairs.push({ emoji: emojis[i], isFlipped: false });
  }
  return pairs
    .map((value) => ({ value, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort)
    .map(({ value }) => value);
}
