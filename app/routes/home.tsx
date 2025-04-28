import React from "react";

export default function Home() {
  const goToMemory = () => {
    window.location.href = "/memory";
  };

  const goToFlag = () => {
    window.location.href = "/flaggame";
  }

  return (
    <div className="HomeDiv">
      <h1 className="HomeTitle">Grames</h1>
      <div className="GameSelect">
        <button className="gameButton" onClick={goToMemory}>
          Memory Game 🧠
        </button>
        <button className="gameButton" onClick={goToFlag}>Guess the Flag 🏳️</button>
        <button className="gameButton">Not Done</button>
        <button className="gameButton">Not Done</button>
      </div>
    </div>
  );
}
