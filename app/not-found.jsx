import Wordmark from './wordmark';
import './world.css';
export default function Missing(){
  return <main className="world lost">
    <div className="paper"/>
    <a href="/" aria-label="Itty Bitty home"><Wordmark/></a>
    <img className="lost-itty" src="/itty-holiday-straight.webp" width="1122" height="1402" alt="Itty in a Christmas hat"/>
    <div className="caption">404 / PAGE NOT FOUND</div>
    <h2>Lost your pencil?</h2>
    <a className="action" href="/">Back to Itty Bitty →</a>
    <a href="/lab">Open Lab ↗</a>
  </main>;
}
