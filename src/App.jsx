import ScrollStory from './story/ScrollStory.jsx';
import { STORY, STORY_DEFAULTS } from './story/storyConfig.js';

export default function App() {
  return (
    <main>
      <ScrollStory story={STORY} defaults={STORY_DEFAULTS} />
    </main>
  );
}
