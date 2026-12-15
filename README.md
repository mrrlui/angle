# AngleLab — Interactive Geometry Teaching App (Grade 7)

**AngleLab** is a zero-dependency, offline-ready interactive web application designed for Junior Secondary 1 (Grade 7, ages 12–13) mathematics classes. It helps students discover *why* angle facts are true through live manipulable SVG diagrams, real-time geometric reasoning, and short animated proofs.

## Features

- **Six Interactive Geometry Topics:**
  1. **Angle sum of a triangle = 180°** — Draggable vertices, animated "Tear & Place on a straight line" proof, and a second "Parallel line through vertex" proof.
  2. **Adjacent angles on a straight line = 180°** — Draggable rays (1 to 3 rays) with animated half-turn proof.
  3. **Angles at a point = 360°** — 3 to 5 draggable rays with animated full-turn proof.
  4. **Vertically opposite angles are equal** — Rotating intersecting lines with step-by-step supplementary-angle proof.
  5. **Non-parallel lines & transversal** — Live counter-example showing corresponding, alternate, and co-interior rules *fail* when lines are not parallel, with a tilt slider to snap them into equality.
  6. **Parallel lines & transversal** — Double-chevron parallel markers, animated proofs for corresponding (translation), alternate (vertically opposite + corresponding), and co-interior (corresponding + straight line), plus a Parallel vs. Non-Parallel comparison toggle.
- **Home & Glossary Page:** Student-friendly reference cards for every Grade 7 angle reason.
- **Quick Check Quiz Mode:** Generates "Find x" and "Name the reason" questions with instant feedback and worked solutions.
- **Classroom-Ready UX:** Mouse, touch, and keyboard support; large drag handles; consistent color coding; and a **Teacher Mode** toggle that enlarges text and hides student hints for projection.

## How to Run Locally

No build tools, Node.js, or internet connection required:

1. Download or clone this repository.
2. Double-click `index.html` to open it directly in any modern browser (Chrome, Edge, Safari, Firefox).

*(All JavaScript modules use classic IIFE scripts so `index.html` works seamlessly over `file://` as well as `https://`.)*

## How to Deploy to GitHub Pages

1. Create a new public repository on GitHub (e.g., `anglelab`).
2. Push all project files to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: AngleLab Grade 7 geometry app"
   git branch -M main
   git remote add origin https://github.com/<your-username>/anglelab.git
   git push -u origin main
   ```
3. In your GitHub repository, go to **Settings → Pages**.
4. Under **Build and deployment → Source**, select **Deploy from a branch**.
5. Choose branch **`main`** and folder **`/ (root)`**, then click **Save**.
6. After ~1 minute, your live classroom URL will appear at `https://<your-username>.github.io/anglelab/`.

## File Structure

```text
anglelab/
├── index.html                 # Main page, navigation tabs, glossary, workspace, quiz
├── styles.css                 # High-contrast responsive styles & Teacher Mode
├── README.md                  # Setup, deployment, and teacher guide
└── js/
    ├── geom.js                # Shared geometry math, SVG helpers, dragging, animations
    ├── app.js                 # Navigation, Teacher Mode, shared toolbar controller
    ├── quiz.js                # Dynamic "Find x" and "Name the reason" quiz module
    └── topics/
        ├── triangleSum.js     # Topic 1: Triangle angle sum (Tear & Parallel proofs)
        ├── straightLine.js    # Topic 2: Adjacent angles on a straight line
        ├── pointAngles.js     # Topic 3: Angles at a point
        ├── vertOpp.js         # Topic 4: Vertically opposite angles
        ├── nonParallel.js     # Topic 5: Non-parallel lines + snap-to-parallel slider
        └── parallel.js        # Topic 6: Parallel lines + animated F/Z/C proofs
```

## Short Teacher Guide

### Suggested Classroom Sequence (2–3 Lessons)
1. **Foundations (Topics 2, 3, 4):** Start with *Straight Line (180°)* and *Angles at a Point (360°)* to establish half-turns and full-turns. Move to *Vertically Opposite* and ask students to predict why $a = c$ before pressing **Play Proof**.
2. **Parallel vs. Non-Parallel (Topics 5 → 6):** Open **Topic 5 (Non-Parallel)** *before* Topic 6. Ask students: *"Are the blue corresponding angles equal?"* Slowly drag the **Line 2 Tilt** slider to `0°` so students experience the exact moment the relationships snap into place. Then transition to **Topic 6** to run the three animated proofs (Corresponding, Alternate, Co-interior).
3. **Triangle Sum (Topic 1):** Begin with the **Tear & Place** animation for intuition, then switch to **2. Parallel Line (Alternate Angles)** to connect Topic 6 directly into a formal proof of why triangles sum to 180°.
4. **Exit Ticket (Quiz Check):** Project 4–5 questions from **Quiz Check** and have students hold up mini-whiteboards with both the numerical answer and the geometric reason.

### Using "Show Reasoning" and "Play Proof" in Class
- Toggle **Teacher Mode** ON when projecting so labels scale up and student hints stay hidden.
- Toggle **Show Reasoning** OFF first when asking the class to predict a rule or calculate a missing angle mentally; toggle it back ON to reveal the live equation and exact wording of the geometric reason.
- Use **Randomize** to show that a rule holds for *every* configuration, not just one textbook diagram.
