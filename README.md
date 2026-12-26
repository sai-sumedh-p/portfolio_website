<h1 align="center">Sai Sumedh P</h1>

<p align="center">
  <strong>Robotics and automation engineering student</strong><br>
  I take machines from CAD and simulation to working hardware.
</p>

<p align="center">
  <a href="https://sai-sumedh-p.github.io/portfolio_website/"><strong>Open the live portfolio</strong></a> &nbsp;·&nbsp;
  <a href="Sai_Sumedh_P_Resume.pdf">Resume</a> &nbsp;·&nbsp;
  <a href="https://www.linkedin.com/in/sai-sumedh-pedarla/">LinkedIn</a> &nbsp;·&nbsp;
  <a href="https://sai-sumedh-p.github.io/portfolio_website/#contact">Contact</a>
</p>

<a href="https://sai-sumedh-p.github.io/portfolio_website/"><img src=".github/assets/preview.webp" width="100%" alt="The portfolio opening: a blueprint drawing turns into a 3D robot, which then turns and moves beside the text while the page scrolls"></a>

## At a glance

| Looking for | An internship in robotics or automation |
|:--|:--|
| **Studying** | B.Tech in Automation and Robotics Engineering, 2024–2028, Amrita Vishwa Vidyapeetham, Coimbatore, India. CGPA 9.02 / 10 |
| **Recent results** | Top 2 of 1,400+ teams at NitiQuest 2026, a national pitching challenge<br>2nd place at the ICSRF 2025 Hackathon, with an INR 50,000 grant |
| **Languages** | English, Hindi, Telugu, Kannada |

## Projects

<table>
<tr>
<td width="50%" valign="top">
<a href="https://sai-sumedh-p.github.io/portfolio_website/#robot-cell"><img src=".github/assets/robot-cell.webp" alt="Drawing of a robot arm stacking blocks"></a>
<h3>Vision-guided industrial robot cell</h3>
A 6-axis Mitsubishi robot that palletizes, stacks and sorts parts by sight, taken from offline simulation to the real machine.<br><br>
<strong>Result:</strong> palletizing 15% faster (11.0 s to 9.3 s per cycle), tool center point calibrated to a 0.207 mm residual error.<br><br>
<code>Mitsubishi RV-8CRL</code> <code>MELFA-BASIC</code> <code>Python</code> <code>OpenCV</code>
</td>
<td width="50%" valign="top">
<a href="https://sai-sumedh-p.github.io/portfolio_website/#crop-vehicle"><img src=".github/assets/crop-vehicle.webp" alt="Drawing of a four-wheeled vehicle with two spray arms over crops"></a>
<h3>Crop-spraying ground vehicle</h3>
Built from the frame up to drive through a field and spray crops, with a centrifugal sprayer I designed from scratch.<br><br>
<strong>Result:</strong> a working vehicle, with the sprayer running after two print iterations.<br><br>
<code>Fusion 360</code> <code>SLA 3D printing</code> <code>Motor control</code>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://sai-sumedh-p.github.io/portfolio_website/ongoing.html#so101"><img src=".github/assets/vla-arm.webp" alt="Interactive drawing of a robot arm moving a block to a chosen place"></a>
<h3>Vision-language-action robot arm</h3>
A 3D-printed SO-ARM101 that turns camera images and instructions into actions. It practises in simulation first.<br><br>
<strong>In progress,</strong> team of 4, final review in March 2027. <a href="https://github.com/sai-sumedh-p/so101-vla-ros2">Repository</a><br><br>
<code>SmolVLA</code> <code>ROS 2</code> <code>MoveIt 2</code> <code>NVIDIA Isaac Sim</code>
</td>
<td width="50%" valign="top">
<a href="https://sai-sumedh-p.github.io/portfolio_website/ongoing.html#turtlebot"><img src=".github/assets/obstacle-avoidance.webp" alt="Interactive map of a mobile robot steering between moving obstacles to a goal"></a>
<h3>Dynamic obstacle avoidance</h3>
A TurtleBot3 that learns to plan its own path while the obstacles around it keep moving.<br><br>
<strong>In progress</strong><br><br>
<code>TurtleBot3</code> <code>Deep reinforcement learning</code> <code>Path planning</code>
</td>
</tr>
</table>

**[NodeToRobot](https://nodetorobot.github.io/)**, December 2026: a free website that teaches ROS 2 in the browser, with a terminal, your own nodes and simulated robots. I planned it, and Claude, an AI assistant, wrote the code. [Repository](https://github.com/sai-sumedh-p/nodetorobot)

More on the site: [smaller projects](https://sai-sumedh-p.github.io/portfolio_website/#projects) and [coursework and labs](https://sai-sumedh-p.github.io/portfolio_website/coursework.html).

## Demos you can try

| Demo | What it computes |
|:--|:--|
| [Robot arm](https://sai-sumedh-p.github.io/portfolio_website/ongoing.html#so101) | Click the table. The arm solves its own joint angles (inverse kinematics) and moves the block there. |
| [Mobile robot](https://sai-sumedh-p.github.io/portfolio_website/ongoing.html#turtlebot) | Click to set a goal. The robot steers around moving obstacles with the dynamic window approach. |
| [Line follower](https://sai-sumedh-p.github.io/portfolio_website/coursework.html) | Tune a PID controller and watch how the robot reacts. |

## How the site works

- **No framework, no build step.** Plain HTML, CSS and JavaScript on GitHub Pages.
- **The 3D robot cannot freeze the page.** It runs in a sandboxed frame with its own process and gets ready behind the loading screen.
- **It adapts to the device.** The page measures how fast the robot is drawn. Slower devices draw fewer pixels, and the slowest show a picture that follows the same path.
- **Small files.** The robot's scene went from 1.2 MB to 0.2 MB. Together with a smaller 3D engine, that cut the first load from 5.7 s to 3.0 s in the same test.

<details>
<summary><strong>Run it on your computer</strong></summary>

```bash
git clone https://github.com/sai-sumedh-p/portfolio_website.git
cd portfolio_website
python -m http.server 8000
```

Then open http://localhost:8000.

| Files | What they do |
|:--|:--|
| `index.html`, `ongoing.html`, `coursework.html` | The three pages |
| `main.js`, `journey.js` | Loading screen, page behavior, and the robot's path while scrolling |
| `lab.js` | The interactive demos |
| `scenes/` | The 3D robots |
| `lanyard/` | The 3D ID card |

</details>

## Credits

The 3D robot is adapted from "NEXBOT - robot character concept" by matan321, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Everything else is listed in [CREDITS.txt](CREDITS.txt).
