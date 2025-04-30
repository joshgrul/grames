import { useMemo, useState } from "react";
import MemoryGame from "./components/memory-game";

// buttons
// piece of state to represent paris (2,4,10) - difficulty
// load game once state(diffulty) selected

export default function Memory() {
  const[dif,setDif] = useState<null | number>(null)
  
  if(dif == null){
    return (<>
    <div className="topText">🕹️Memory🧠</div>
    <div className="buttonDiv">
    <button className="difButtonE" onClick={()=>setDif(3)}>Easy</button>
    <button className="difButtonM" onClick={()=>setDif(5)}>Normal</button>
    <button className="difButtonH" onClick={()=>setDif(8)}>Hard</button>
    <button className="difButtonX" onClick={()=>setDif(12)}>Expert</button>
    </div>
    </>)
  }
  return <MemoryGame difficulty={dif}></MemoryGame>
}