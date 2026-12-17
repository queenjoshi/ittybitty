import Wordmark from './wordmark';
import './world.css';
export default function Missing(){
  return <main className="world lost">
    <div className="paper"/>
    <a href="/" aria-label="Itty Bitty home"><Wordmark/></a>
    <div className="caption">404 / PAGE NOT FOUND</div>
    <h2>Lost your pencil?</h2>
    <a className="action" href="/">Back to Itty Bitty →</a>
    <a href="/lab">Open Lab ↗</a>
  </main>;
}
