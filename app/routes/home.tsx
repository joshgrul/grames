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
      <div className="HomeTitle">
      <img className= "w-full max-w-xl" src="toplogo.png"></img>
      </div>
      <div className="GameSelect">
        <button className="gameButton" onClick={goToMemory}>
          <h1 className="E1">Memory Flip</h1><h1 className="E2">Game</h1><h1 className="E3">🧠</h1>
        </button>
        <button className="gameButton" onClick={goToFlag}>
        <h1 className="E4">Guess the</h1><h1 className="E5">Flag</h1><h1 className="E6">🏳️</h1>
        </button>
      </div>
    </div>
  );
}
