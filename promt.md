You are an expert game developer and frontend engineer.

Build a complete “Pikachu Onet” matching game (tile connect game) with the following requirements:

1. Core Gameplay:
- Display a grid board (default 10x6 or 12x8 tiles).
- Each tile contains an icon/image, with all tiles appearing in pairs.
- The player can select two identical tiles.
- Tiles can only be removed if they can be connected by a path with maximum 3 straight lines (classic Pikachu/Onet rules).
- When a valid match is made, remove the tiles and update the board.
- If invalid, deselect tiles.

2. Game Mechanics:
- Timer countdown (e.g., 180 seconds).
- Score system:
  + Correct match: +10 points
  + Combo bonus for consecutive matches
- Shuffle button (limited uses, e.g., 3 times).
- Hint button (highlight a valid pair, limited uses).

3. UI/UX:
- Clean, modern interface.
- Smooth animations when selecting and removing tiles.
- Highlight connection path visually.
- Responsive design for desktop and mobile.
- Show:
  + Score
  + Time remaining
  + Remaining tiles

4. Game States:
- Start screen
- Playing
- Pause
- Game Over (when time runs out or no moves left)
- Win screen (all tiles cleared)

5. Technical Requirements:
- Use HTML, CSS, and JavaScript (or React if preferred).
- Structure code clearly (components, logic separation).
- Implement pathfinding logic for tile connection (max 3 lines, no crossing tiles).
- Ensure performance is smooth.

6. Optional Enhancements:
- Multiple levels with increasing difficulty
- Different themes (animals, food, emojis)
- Sound effects and background music
- Save high score locally

7. Output:
- Provide full working code
- Include comments explaining key logic (especially connection algorithm)
- Ensure the game can run directly in browser

Think step by step and ensure the connection logic is correct and optimized.