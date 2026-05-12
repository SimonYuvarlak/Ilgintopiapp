import './App.css';
import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Container,
  Typography,
  Button,
  TextField,
  IconButton,
  Box,
  Paper,
  Stack,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip,
} from '@mui/material';

const DEFAULT_CHALLENGES = [
  { text: "START", emoji: "🏁" },
  { text: "TAKE A SHOT", emoji: "🥃" },
  { text: "TWERK 30s OR SHOW LAST PIC", emoji: "🍑" },
  { text: "GROUP SELFIE", emoji: "🤳" },
  { text: "SAFE ZONE", emoji: "🛡️" },
  { text: "MIX IT UP!", emoji: "🌀" },
  { text: "TRUTH OR DARE", emoji: "🎭" },
  { text: "MAKE A RULE", emoji: "📜" },
  { text: "PICK SOMEONE: 3 SHOTS", emoji: "👉" },
  { text: "SPIN BOTTLE: LAP DANCE", emoji: "💃" },
  { text: "BOTH NEIGHBOURS DRINK", emoji: "🍻" },
  { text: "EVERYONE TAKE A SHOT", emoji: "🥂" },
  { text: "BIGGEST TURN ON?", emoji: "🔥" },
  { text: "DRAW A TATTOO ON SOMEONE", emoji: "🖊️" },
  { text: "ROCK PAPER SCISSORS (LOSER DRINKS)", emoji: "✊" },
  { text: "2 + 1 = 3 SHOTS!", emoji: "💥" },
  { text: "SAFE ZONE", emoji: "🛡️" },
  { text: "SHARE A FUNNY STORY", emoji: "😂" },
  { text: "FLIP COIN: HEADS 1, TAILS 2", emoji: "🪙" },
  { text: "BOYS ONLY! DRINK UP", emoji: "👨" },
  { text: "2 TRUTHS 1 LIE (LOSERS DRINK)", emoji: "🤥" },
  { text: "TAKE A SHOT, NO HANDS", emoji: "🙌" },
  { text: "ASK ANYONE A QUESTION", emoji: "❓" },
  { text: "10 SQUATS + 3 SHOTS", emoji: "🏋️" },
  { text: "NEVER HAVE I EVER", emoji: "🙊" },
  { text: "EVERYONE TAKE A SHOT", emoji: "🥂" },
  { text: "GIRLS ONLY! DRINK UP", emoji: "👩" },
  { text: "GUESS THE WORD", emoji: "🔤" },
  { text: "FINISH EVERYONE'S DRINK", emoji: "🍷" },
  { text: "SAFE ZONE", emoji: "🛡️" },
  { text: "SHOTGUN", emoji: "🍺" },
  { text: "BLUE TICKET", emoji: "🎫" },
  { text: "GREEN TICKET", emoji: "🎫" },
  { text: "ORANGE TICKET", emoji: "🎫" },
  { text: "PURPLE TICKET", emoji: "🎫" },
  { text: "FINISH", emoji: "🏆" },
];

const COLORS = [
  '#ff4b8b', '#5b6cff', '#22c8b9', '#ff9d2e',
  '#b14bff', '#3ecf72', '#ff5b5b', '#1dc8e8',
  '#ff7a45', '#a47148', '#7d8fa3', '#cddc39',
];

const AVATARS = ['🦊','🐼','🐸','🐵','🐯','🦄','🐧','🐙','🦁','🐨','🐰','🐶','🐮','🐷','🐔','🐲'];

const MIN_SQUARES = 8;
const MAX_SQUARES = 60;

const STORAGE_KEY = 'shotRoulette:v3';

const loadState = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};
const saveState = (state) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
};

// cellSize chosen so cells sit edge-to-edge around the perimeter with no overlap.
// Derivation: each side has N/4 "slots", with corners shared across sides.
// Slot width on a side = (1 - 2*halfCell) / (N/4). For cells to be flush,
// slot width === cellSize, which solves to cellSize = 400/(N+4) %.
const cellSizePct = (N) => Math.max(6, Math.min(13, 400 / (N + 4)));

// Distribute N squares around the perimeter of a unit board, with positions
// 0, N/4, N/2, 3N/4 anchored at the four corners. Cells are inset by half
// a cell so they sit fully inside the board.
// Starts at bottom-right corner (START=0), goes counterclockwise.
const posToCenter = (pos, N) => {
  const m = cellSizePct(N) / 200; // half-cell as fraction of board
  const inner = 1 - 2 * m;
  const p = (pos / N) * 4;
  let x, y;
  if (p < 1) { x = (1 - m) - p * inner; y = 1 - m; }
  else if (p < 2) { x = m; y = (1 - m) - (p - 1) * inner; }
  else if (p < 3) { x = m + (p - 2) * inner; y = m; }
  else { x = 1 - m; y = m + (p - 3) * inner; }
  return { x, y };
};

// Visual tiers:
//   - corners (START/FINISH) — bold gradient, attention-grabbing
//   - "special" cells (SAFE, EVERYONE, tickets, shots) — soft pastel tints
//   - everything else — near-white, low saturation, fades into background
const cellTint = (idx, N, challenge) => {
  const c = (challenge.text || '').toUpperCase();
  if (idx === 0)
    return { bg: 'linear-gradient(135deg, #4ade80, #16a34a)', fg: '#fff', tier: 'corner' };
  if (idx === N - 1)
    return { bg: 'linear-gradient(135deg, #fbbf24, #f59e0b)', fg: '#1a1a2e', tier: 'corner' };
  if (c.includes('SAFE'))
    return { bg: '#e0f2fe', fg: '#0c4a6e', tier: 'special' };
  if (c.includes('EVERYONE'))
    return { bg: '#fee2e2', fg: '#991b1b', tier: 'special' };
  if (c.includes('BLUE')) return { bg: '#dbeafe', fg: '#1e40af', tier: 'special' };
  if (c.includes('GREEN')) return { bg: '#dcfce7', fg: '#166534', tier: 'special' };
  if (c.includes('ORANGE')) return { bg: '#ffedd5', fg: '#9a3412', tier: 'special' };
  if (c.includes('PURPLE')) return { bg: '#f3e8ff', fg: '#6b21a8', tier: 'special' };
  if (c.includes('SHOT'))
    return { bg: '#fef3c7', fg: '#92400e', tier: 'special' };
  return { bg: '#fafafa', fg: '#374151', tier: 'normal' };
};

const playfulShadow = '0 10px 25px rgba(91, 108, 255, 0.18), 0 4px 8px rgba(0,0,0,0.06)';

// ---------- Editor dialog ----------

function ChallengeEditor({ open, challenges, onChange, onClose }) {
  const update = (i, field, val) => {
    const next = challenges.map((c, idx) =>
      idx === i ? { ...c, [field]: val } : c
    );
    onChange(next);
  };
  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= challenges.length) return;
    const next = [...challenges];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const remove = (i) => {
    if (challenges.length <= MIN_SQUARES) return;
    onChange(challenges.filter((_, idx) => idx !== i));
  };
  const add = () => {
    if (challenges.length >= MAX_SQUARES) return;
    onChange([...challenges, { text: 'NEW SQUARE', emoji: '✨' }]);
  };
  const reset = () => onChange(DEFAULT_CHALLENGES);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: 4 } }}>
      <DialogTitle sx={{ fontWeight: 800, fontFamily: 'Fredoka' }}>
        ✏️ Edit squares
        <Typography variant="body2" sx={{ opacity: 0.6, fontWeight: 500 }}>
          {challenges.length} / {MAX_SQUARES} · min {MIN_SQUARES}
        </Typography>
      </DialogTitle>
      <DialogContent dividers sx={{ p: 1.5 }}>
        <Stack spacing={1}>
          {challenges.map((c, i) => (
            <Stack
              key={i}
              direction="row"
              spacing={0.5}
              alignItems="center"
              sx={{
                p: 1,
                borderRadius: 2,
                bgcolor: i === 0 ? '#dcfce7' : i === challenges.length - 1 ? '#fef3c7' : '#f9fafb',
                border: '1px solid rgba(0,0,0,0.05)',
              }}
            >
              <Typography sx={{ width: 26, textAlign: 'center', fontWeight: 700, opacity: 0.5, fontSize: 13 }}>
                {i}
              </Typography>
              <TextField
                size="small"
                value={c.emoji}
                onChange={(e) => update(i, 'emoji', e.target.value)}
                inputProps={{ style: { textAlign: 'center', fontSize: 18, padding: '6px 4px', width: 36 } }}
              />
              <TextField
                size="small"
                fullWidth
                value={c.text}
                onChange={(e) => update(i, 'text', e.target.value)}
                inputProps={{ style: { fontWeight: 600 } }}
              />
              <IconButton size="small" onClick={() => move(i, -1)} disabled={i === 0}>↑</IconButton>
              <IconButton size="small" onClick={() => move(i, 1)} disabled={i === challenges.length - 1}>↓</IconButton>
              <IconButton
                size="small"
                onClick={() => remove(i)}
                disabled={challenges.length <= MIN_SQUARES}
                sx={{ color: '#ff5b5b' }}
              >
                ✕
              </IconButton>
            </Stack>
          ))}
        </Stack>

        <Button
          fullWidth
          onClick={add}
          disabled={challenges.length >= MAX_SQUARES}
          sx={{
            mt: 2,
            py: 1.4,
            borderRadius: 3,
            border: '2px dashed #b14bff66',
            color: '#b14bff',
            fontWeight: 700,
          }}
        >
          ✨ Add square
        </Button>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={reset} sx={{ color: '#7d8fa3', fontWeight: 600 }}>
          Reset to defaults
        </Button>
        <Box sx={{ flex: 1 }} />
        <Button
          onClick={onClose}
          variant="contained"
          sx={{
            borderRadius: 3,
            px: 4,
            fontWeight: 700,
            color: '#fff',
            background: 'linear-gradient(90deg, #ff4b8b, #b14bff, #5b6cff)',
            textTransform: 'none',
          }}
        >
          Done
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ---------- Setup ----------

function Setup({ initialPlayers, onStart, challenges, onChangeChallenges }) {
  const [players, setPlayers] = useState(
    initialPlayers ?? [
      { name: '', avatar: AVATARS[0] },
      { name: '', avatar: AVATARS[1] },
    ]
  );
  const [editorOpen, setEditorOpen] = useState(false);

  const updateName = (i, v) =>
    setPlayers(players.map((p, idx) => (idx === i ? { ...p, name: v } : p)));

  const cycleAvatar = (i) =>
    setPlayers(
      players.map((p, idx) => {
        if (idx !== i) return p;
        const used = players.map((x) => x.avatar);
        const candidates = AVATARS.filter((a) => a === p.avatar || !used.includes(a));
        const cur = candidates.indexOf(p.avatar);
        const next = candidates[(cur + 1) % candidates.length];
        return { ...p, avatar: next };
      })
    );

  const addPlayer = () => {
    if (players.length >= 12) return;
    const used = players.map((p) => p.avatar);
    const av = AVATARS.find((a) => !used.includes(a)) || AVATARS[players.length % AVATARS.length];
    setPlayers([...players, { name: '', avatar: av }]);
  };

  const removePlayer = (i) =>
    players.length > 2 && setPlayers(players.filter((_, idx) => idx !== i));

  const cleaned = players.map((p, i) => ({
    name: p.name.trim() || `Player ${i + 1}`,
    avatar: p.avatar,
  }));

  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <Box sx={{ textAlign: 'center', mb: 4 }}>
        <Box sx={{ display: 'inline-block', fontSize: 64, animation: 'floaty 3s ease-in-out infinite' }}>
          🍻
        </Box>
        <Typography
          className="display"
          sx={{
            fontSize: { xs: 38, sm: 52 },
            fontWeight: 700,
            background: 'linear-gradient(90deg, #ff4b8b, #b14bff, #5b6cff)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            lineHeight: 1,
            mt: 1,
          }}
        >
          SHOT ROULETTE
        </Typography>
        <Typography sx={{ mt: 1.5, opacity: 0.7, fontSize: 18 }}>
          Roll, dare, drink. Repeat. 🎲
        </Typography>
      </Box>

      <Paper
        elevation={0}
        sx={{
          p: 3,
          borderRadius: 5,
          background: 'rgba(255,255,255,0.7)',
          backdropFilter: 'blur(10px)',
          boxShadow: playfulShadow,
          border: '1px solid rgba(255,255,255,0.8)',
        }}
      >
        <Stack spacing={1.5}>
          {players.map((p, i) => (
            <Stack
              direction="row"
              spacing={1.2}
              alignItems="center"
              key={i}
              sx={{
                p: 1,
                borderRadius: 3,
                bgcolor: 'rgba(255,255,255,0.6)',
                border: `2px solid ${COLORS[i % COLORS.length]}33`,
              }}
            >
              <Box
                onClick={() => cycleAvatar(i)}
                sx={{
                  width: 48, height: 48, borderRadius: '50%',
                  background: `linear-gradient(135deg, ${COLORS[i % COLORS.length]}, ${COLORS[i % COLORS.length]}aa)`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 26, cursor: 'pointer', flexShrink: 0,
                  boxShadow: `0 4px 12px ${COLORS[i % COLORS.length]}66`,
                  transition: 'transform .2s',
                  '&:hover': { transform: 'scale(1.1) rotate(-8deg)' },
                  '&:active': { transform: 'scale(0.95)' },
                }}
              >
                {p.avatar}
              </Box>
              <TextField
                fullWidth
                variant="standard"
                placeholder={`Player ${i + 1}`}
                value={p.name}
                onChange={(e) => updateName(i, e.target.value)}
                InputProps={{ disableUnderline: true, sx: { fontSize: 18, fontWeight: 600, px: 1 } }}
              />
              <IconButton
                onClick={() => removePlayer(i)}
                disabled={players.length <= 2}
                sx={{ color: COLORS[i % COLORS.length] }}
              >
                ✕
              </IconButton>
            </Stack>
          ))}

          <Button
            onClick={addPlayer}
            disabled={players.length >= 12}
            sx={{
              mt: 1, py: 1.4, borderRadius: 3,
              border: '2px dashed #b14bff66', color: '#b14bff',
              fontWeight: 700, fontSize: 16,
              '&:hover': { bgcolor: '#b14bff11', border: '2px dashed #b14bff' },
            }}
          >
            ✨ Add player
          </Button>
        </Stack>
      </Paper>

      <Stack direction="row" spacing={1.5} sx={{ mt: 3 }}>
        <Button
          onClick={() => setEditorOpen(true)}
          sx={{
            flex: 1, py: 1.8, fontSize: 16, fontWeight: 700, borderRadius: 4,
            color: '#1a1a2e', background: '#fff', border: '2px solid #1a1a2e',
            boxShadow: '0 5px 0 #1a1a2e', textTransform: 'none',
            '&:hover': { background: '#fff', transform: 'translateY(-1px)' },
            '&:active': { transform: 'translateY(2px)', boxShadow: '0 2px 0 #1a1a2e' },
          }}
        >
          ✏️ Edit squares ({challenges.length})
        </Button>
        <Button
          onClick={() => onStart(cleaned)}
          sx={{
            flex: 2, py: 1.8, fontSize: 18, fontWeight: 700, borderRadius: 4,
            color: '#fff',
            background: 'linear-gradient(90deg, #ff4b8b, #b14bff, #5b6cff)',
            backgroundSize: '200% 100%', animation: 'shimmer 4s linear infinite',
            boxShadow: '0 8px 24px rgba(177, 75, 255, 0.45)', textTransform: 'none',
            '&:hover': { filter: 'brightness(1.05)', transform: 'translateY(-2px)' },
          }}
        >
          🚀 LET'S PLAY
        </Button>
      </Stack>

      <ChallengeEditor
        open={editorOpen}
        challenges={challenges}
        onChange={onChangeChallenges}
        onClose={() => setEditorOpen(false)}
      />
    </Container>
  );
}

// ---------- Cell ----------

function Cell({ idx, N, challenge, isCurrent }) {
  const { x, y } = posToCenter(idx, N);
  const size = cellSizePct(N);
  const tint = cellTint(idx, N, challenge);
  const isCorner = tint.tier === 'corner';
  const cornerLabel = idx === 0 ? 'START' : idx === N - 1 ? 'FINISH' : null;

  return (
    <Box
      sx={{
        position: 'absolute',
        top: `${y * 100}%`,
        left: `${x * 100}%`,
        width: `${size}cqw`,
        height: `${size}cqw`,
        transform: 'translate(-50%, -50%)',
        background: tint.bg,
        color: tint.fg,
        border: isCurrent
          ? '2px solid #1a1a2e'
          : '1px solid rgba(0,0,0,0.06)',
        borderRadius: `${Math.max(0.6, size * 0.1)}cqw`,
        padding: '0.3cqw',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '0.15cqw',
        overflow: 'hidden',
        boxShadow: isCurrent
          ? '0 0 0 0.4cqw rgba(255, 209, 102, 0.85), 0 0.8cqw 1.6cqw rgba(0,0,0,0.3)'
          : isCorner
          ? '0 0.3cqw 0.6cqw rgba(0,0,0,0.18)'
          : 'none',
        transition: 'all .25s',
        zIndex: isCurrent ? 3 : isCorner ? 2 : 1,
      }}
    >
      <Box
        sx={{
          fontSize: `${size * 0.42}cqw`,
          lineHeight: 1,
          textAlign: 'center',
          filter: isCorner ? 'drop-shadow(0 1px 1px rgba(0,0,0,0.2))' : 'none',
        }}
      >
        {challenge.emoji}
      </Box>
      <Typography
        sx={{
          fontSize: `${Math.max(0.9, size * 0.11)}cqw`,
          fontWeight: isCorner ? 800 : 600,
          lineHeight: 1.05,
          textAlign: 'center',
          wordBreak: 'break-word',
          letterSpacing: isCorner ? 0.5 : 0,
          width: '100%',
          opacity: isCorner ? 1 : 0.85,
          textTransform: 'uppercase',
        }}
      >
        {cornerLabel ?? challenge.text}
      </Typography>
    </Box>
  );
}

function Token({ pos, N, color, avatar, peerIndex, isCurrent }) {
  const { x, y } = posToCenter(pos, N);
  const cell = cellSizePct(N);
  const tokenPct = cell * 0.5;
  const offX = ((peerIndex % 2) - 0.5) * cell * 0.45;
  const offY = (Math.floor(peerIndex / 2) - 0.5) * cell * 0.45;
  return (
    <Box
      sx={{
        position: 'absolute',
        top: `calc(${y * 100}% + ${offY}cqw)`,
        left: `calc(${x * 100}% + ${offX}cqw)`,
        width: `${tokenPct}cqw`,
        height: `${tokenPct}cqw`,
        background: `radial-gradient(circle at 30% 30%, #ffffff66, ${color})`,
        border: `${tokenPct * 0.08}cqw solid #fff`,
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: `${tokenPct * 0.55}cqw`,
        transform: `translate(-50%, -50%) scale(${isCurrent ? 1.2 : 1})`,
        transition: 'top .35s cubic-bezier(.34,1.56,.64,1), left .35s cubic-bezier(.34,1.56,.64,1), transform .25s',
        boxShadow: isCurrent
          ? `0 0 0 ${tokenPct * 0.12}cqw ${color}55, 0 0.6cqw 1.4cqw rgba(0,0,0,0.35)`
          : '0 0.3cqw 0.7cqw rgba(0,0,0,0.3)',
        animation: isCurrent ? 'pulseGlow 1.6s ease-in-out infinite' : 'none',
        zIndex: isCurrent ? 6 : 4,
        pointerEvents: 'none',
      }}
    >
      {avatar}
    </Box>
  );
}

// ---------- Confetti ----------

function Confetti({ count = 80 }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }).map(() => ({
        left: Math.random() * 100,
        delay: Math.random() * 2,
        duration: 3 + Math.random() * 3,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        size: 8 + Math.random() * 10,
        rotate: Math.random() * 360,
      })),
    [count]
  );
  return (
    <Box sx={{ position: 'fixed', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 50 }}>
      {pieces.map((p, i) => (
        <Box
          key={i}
          sx={{
            position: 'absolute', top: 0, left: `${p.left}%`,
            width: p.size, height: p.size * 0.4,
            bgcolor: p.color, borderRadius: '2px',
            transform: `rotate(${p.rotate}deg)`,
            animation: `confettiFall ${p.duration}s ${p.delay}s linear infinite`,
          }}
        />
      ))}
    </Box>
  );
}

// ---------- Game ----------

function Game({
  players,
  challenges,
  onChangeChallenges,
  gameState,
  onChangeGameState,
  onRestart,
  onEndGame,
}) {
  const N = challenges.length;
  const LAST = N - 1;

  // Clamp positions if challenges shrank under players
  useEffect(() => {
    const clamped = gameState.positions.map((p) => Math.min(p, LAST));
    if (clamped.some((v, i) => v !== gameState.positions[i])) {
      onChangeGameState({ ...gameState, positions: clamped });
    }
  }, [LAST]); // eslint-disable-line react-hooks/exhaustive-deps

  const [editorOpen, setEditorOpen] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [diceKey, setDiceKey] = useState(0);
  const spinTimer = useRef(null);
  const stepTimer = useRef(null);

  useEffect(() => () => {
    if (spinTimer.current) clearInterval(spinTimer.current);
    if (stepTimer.current) clearTimeout(stepTimer.current);
  }, []);

  const { positions, turn, dice, winner } = gameState;

  const current = players[turn];
  const currentColor = COLORS[turn % COLORS.length];
  const currentPos = Math.min(positions[turn] ?? 0, LAST);
  const currentChallenge = challenges[currentPos] ?? challenges[0];

  const roll = () => {
    if (rolling || winner !== null) return;
    setRolling(true);
    setDiceKey((k) => k + 1);

    let ticks = 0;
    spinTimer.current = setInterval(() => {
      const tickVal = Math.floor(Math.random() * 6) + 1;
      onChangeGameState((s) => ({ ...s, dice: tickVal }));
      ticks += 1;
      if (ticks >= 9) {
        clearInterval(spinTimer.current);
        const final = Math.floor(Math.random() * 6) + 1;
        const from = positions[turn];
        const to = Math.min(from + final, LAST);
        onChangeGameState((s) => ({ ...s, dice: final }));

        let cur = from;
        const step = () => {
          if (cur >= to) {
            setRolling(false);
            if (to >= LAST) {
              setTimeout(() => {
                onChangeGameState((s) => ({ ...s, winner: turn }));
              }, 400);
            }
            return;
          }
          cur += 1;
          onChangeGameState((s) => {
            const next = [...s.positions];
            next[turn] = cur;
            return { ...s, positions: next };
          });
          stepTimer.current = setTimeout(step, 280);
        };
        stepTimer.current = setTimeout(step, 400);
      }
    }, 70);
  };

  const nextTurn = () => {
    onChangeGameState((s) => ({
      ...s,
      dice: null,
      turn: (s.turn + 1) % players.length,
    }));
  };

  if (winner !== null) {
    const w = players[winner];
    return (
      <>
        <Confetti />
        <Container maxWidth="sm" sx={{ py: 8, textAlign: 'center', position: 'relative', zIndex: 51 }}>
          <Box sx={{ fontSize: 96, animation: 'wobble 1.2s ease-in-out infinite' }}>👑</Box>
          <Box sx={{ fontSize: 80, mt: -2, animation: 'popIn .6s ease-out' }}>{w.avatar}</Box>
          <Typography
            className="display"
            sx={{
              mt: 2, fontSize: { xs: 36, sm: 56 }, fontWeight: 700,
              background: `linear-gradient(90deg, ${COLORS[winner % COLORS.length]}, #ff4b8b, #fbbf24)`,
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            }}
          >
            {w.name} WINS!
          </Typography>
          <Typography sx={{ mt: 1, fontSize: 20, opacity: 0.75 }}>
            Everyone else: finish your drink. 🍷
          </Typography>
          <Stack direction="row" spacing={2} justifyContent="center" sx={{ mt: 4 }}>
            <Button
              onClick={onRestart}
              sx={{
                py: 1.6, px: 4, fontSize: 17, fontWeight: 700, borderRadius: 4,
                color: '#fff',
                background: 'linear-gradient(90deg, #ff4b8b, #b14bff, #5b6cff)',
                boxShadow: '0 8px 24px rgba(177, 75, 255, 0.45)',
                textTransform: 'none',
              }}
            >
              🎉 Play Again
            </Button>
            <Button
              onClick={onEndGame}
              sx={{
                py: 1.6, px: 4, fontSize: 17, fontWeight: 700, borderRadius: 4,
                color: '#1a1a2e', background: '#fff', border: '2px solid #1a1a2e',
                boxShadow: '0 5px 0 #1a1a2e', textTransform: 'none',
              }}
            >
              New Players
            </Button>
          </Stack>
        </Container>
      </>
    );
  }

  const peersAt = (p) => positions.map((v, i) => (v === p ? i : -1)).filter((i) => i !== -1);

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2, gap: 1, flexWrap: 'wrap' }}>
        <Typography
          className="display"
          sx={{
            fontSize: { xs: 20, sm: 28 }, fontWeight: 700,
            background: 'linear-gradient(90deg, #ff4b8b, #b14bff, #5b6cff)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}
        >
          🍻 SHOT ROULETTE
        </Typography>
        <Stack direction="row" spacing={1}>
          <Tooltip title="Edit / add squares">
            <Button
              size="small"
              onClick={() => setEditorOpen(true)}
              sx={{
                fontWeight: 700, borderRadius: 3, px: 2,
                color: '#1a1a2e', border: '2px solid #1a1a2e',
                textTransform: 'none',
                '&:hover': { bgcolor: 'rgba(0,0,0,0.04)' },
              }}
            >
              ✏️ Edit ({N})
            </Button>
          </Tooltip>
          <Button
            size="small"
            onClick={onEndGame}
            sx={{ color: '#7d8fa3', fontWeight: 600 }}
          >
            End game
          </Button>
        </Stack>
      </Stack>

      <Box
        sx={{
          position: 'relative',
          width: '100%',
          maxWidth: 780,
          aspectRatio: '1 / 1',
          mx: 'auto',
          background: 'linear-gradient(135deg, #2a2a4a, #1f2a4a)',
          padding: '4px',
          borderRadius: 4,
          boxShadow: '0 20px 50px rgba(26, 26, 46, 0.35), 0 6px 14px rgba(0,0,0,0.15)',
          containerType: 'inline-size',
        }}
      >
        {/* Center panel */}
        <Box
          sx={{
            position: 'absolute',
            top: `${cellSizePct(N) + 1.5}%`,
            left: `${cellSizePct(N) + 1.5}%`,
            right: `${cellSizePct(N) + 1.5}%`,
            bottom: `${cellSizePct(N) + 1.5}%`,
            borderRadius: 4,
            background: '#ffffff',
            px: { xs: 2, sm: 3, md: 4 },
            py: { xs: 2, sm: 3 },
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'stretch',
            justifyContent: 'space-between',
            boxShadow: '0 6px 18px rgba(0,0,0,0.18)',
            overflow: 'hidden',
            zIndex: 1,
          }}
        >
          {/* Top: who & dice */}
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Box
              sx={{
                width: { xs: 42, sm: 52, md: 60 },
                height: { xs: 42, sm: 52, md: 60 },
                borderRadius: '50%',
                background: `radial-gradient(circle at 30% 30%, #ffffff66, ${currentColor})`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: { xs: 22, sm: 28, md: 32 },
                boxShadow: `0 4px 10px ${currentColor}55`,
                flexShrink: 0,
              }}
            >
              {current.avatar}
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: 11, opacity: 0.55, textTransform: 'uppercase', letterSpacing: 1, lineHeight: 1 }}>
                Your turn
              </Typography>
              <Typography
                className="display"
                sx={{
                  fontSize: { xs: 18, sm: 24, md: 28 }, fontWeight: 700,
                  color: currentColor, lineHeight: 1.1,
                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}
              >
                {current.name}
              </Typography>
            </Box>
            <Box
              key={diceKey}
              sx={{
                width: { xs: 48, sm: 60, md: 68 },
                height: { xs: 48, sm: 60, md: 68 },
                borderRadius: 2.5,
                background: '#fff',
                border: '2.5px solid #1a1a2e',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: { xs: 24, sm: 32, md: 38 },
                fontWeight: 900, color: '#1a1a2e',
                boxShadow: '0 4px 0 #1a1a2e',
                animation: rolling ? 'diceShake .35s ease-in-out infinite' : 'none',
                flexShrink: 0,
              }}
            >
              {dice ?? '🎲'}
            </Box>
          </Stack>

          {/* Middle: the challenge */}
          <Box
            sx={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              px: 1,
              py: 1,
            }}
          >
            <Box
              sx={{
                fontSize: { xs: 56, sm: 72, md: 88 },
                lineHeight: 1,
                mb: 1.5,
                filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.12))',
              }}
            >
              {currentChallenge.emoji}
            </Box>
            <Typography
              sx={{
                fontWeight: 800,
                textAlign: 'center',
                fontSize: { xs: 16, sm: 20, md: 24 },
                lineHeight: 1.15,
                color: '#1a1a2e',
                textTransform: 'uppercase',
                letterSpacing: 0.3,
              }}
            >
              {dice === null && currentPos === 0
                ? 'Roll to start!'
                : currentChallenge.text}
            </Typography>
          </Box>

          {/* Bottom: actions */}
          <Stack direction="row" spacing={1}>
            <Button
              fullWidth
              disabled={rolling}
              onClick={roll}
              sx={{
                py: { xs: 1, sm: 1.4 }, fontWeight: 800, borderRadius: 3,
                textTransform: 'none', fontSize: { xs: 14, sm: 16 },
                color: '#fff',
                background: `linear-gradient(135deg, ${currentColor}, ${currentColor}cc)`,
                boxShadow: `0 4px 0 ${currentColor}88`,
                '&:hover': {
                  background: `linear-gradient(135deg, ${currentColor}, ${currentColor}cc)`,
                  filter: 'brightness(1.08)', transform: 'translateY(-1px)',
                },
                '&:active': { transform: 'translateY(2px)', boxShadow: `0 1px 0 ${currentColor}88` },
                '&:disabled': { color: '#fff', opacity: 0.7 },
              }}
            >
              {rolling ? '🎲 ...' : '🎲 ROLL'}
            </Button>
            <Button
              fullWidth
              disabled={rolling || dice === null}
              onClick={nextTurn}
              sx={{
                py: { xs: 1, sm: 1.4 }, fontWeight: 800, borderRadius: 3,
                textTransform: 'none', fontSize: { xs: 14, sm: 16 },
                color: '#1a1a2e', background: '#fff', border: '2px solid #1a1a2e',
                boxShadow: '0 4px 0 #1a1a2e',
                '&:hover': { background: '#fff', transform: 'translateY(-1px)' },
                '&:active': { transform: 'translateY(2px)', boxShadow: '0 1px 0 #1a1a2e' },
              }}
            >
              NEXT →
            </Button>
          </Stack>
        </Box>

        {/* Squares */}
        {challenges.map((c, i) => (
          <Cell key={i} idx={i} N={N} challenge={c} isCurrent={positions[turn] === i} />
        ))}

        {/* Tokens */}
        {players.map((p, i) => {
          const peers = peersAt(positions[i] ?? 0);
          return (
            <Token
              key={i}
              pos={Math.min(positions[i] ?? 0, LAST)}
              N={N}
              color={COLORS[i % COLORS.length]}
              avatar={p.avatar}
              peerIndex={peers.indexOf(i)}
              isCurrent={i === turn}
            />
          );
        })}
      </Box>

      <Paper
        sx={{
          mt: 3, p: 2, borderRadius: 4,
          background: 'rgba(255,255,255,0.7)',
          backdropFilter: 'blur(10px)',
          boxShadow: playfulShadow,
          border: '1px solid rgba(255,255,255,0.8)',
        }}
      >
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
          {players.map((p, i) => (
            <Chip
              key={i}
              avatar={
                <Box sx={{
                  width: 26, height: 26, borderRadius: '50%',
                  background: `radial-gradient(circle at 30% 30%, #ffffff66, ${COLORS[i % COLORS.length]})`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14,
                }}>
                  {p.avatar}
                </Box>
              }
              label={`${p.name} · ${Math.min(positions[i] ?? 0, LAST)}/${LAST}`}
              sx={{
                fontWeight: i === turn ? 800 : 600, fontSize: 14, height: 36, px: 0.5,
                color: i === turn ? '#fff' : '#1a1a2e',
                background: i === turn
                  ? `linear-gradient(90deg, ${COLORS[i % COLORS.length]}, ${COLORS[i % COLORS.length]}cc)`
                  : 'rgba(255,255,255,0.8)',
                border: `2px solid ${COLORS[i % COLORS.length]}${i === turn ? 'ff' : '44'}`,
                boxShadow: i === turn ? `0 4px 12px ${COLORS[i % COLORS.length]}66` : 'none',
              }}
            />
          ))}
        </Stack>
      </Paper>

      <ChallengeEditor
        open={editorOpen}
        challenges={challenges}
        onChange={onChangeChallenges}
        onClose={() => setEditorOpen(false)}
      />
    </Container>
  );
}

// ---------- App (state + persistence) ----------

const validChallenges = (arr) =>
  Array.isArray(arr) &&
  arr.length >= MIN_SQUARES &&
  arr.every((c) => c && typeof c.text === 'string' && typeof c.emoji === 'string');

const initialFromStorage = () => {
  const raw = loadState();
  return {
    challenges: validChallenges(raw?.challenges) ? raw.challenges : DEFAULT_CHALLENGES,
    players: Array.isArray(raw?.players) && raw.players.length >= 2 ? raw.players : null,
    gameState: raw?.gameState ?? null,
  };
};

function App() {
  const [{ challenges, players, gameState }, setAll] = useState(initialFromStorage);

  useEffect(() => {
    document.title = '🍻 Shot Roulette';
  }, []);

  // Persist on every change
  useEffect(() => {
    saveState({ challenges, players, gameState });
  }, [challenges, players, gameState]);

  const setChallenges = (next) => {
    const arr = typeof next === 'function' ? next(challenges) : next;
    setAll((s) => ({ ...s, challenges: arr }));
  };

  const startGame = (cleanedPlayers) => {
    setAll((s) => ({
      ...s,
      players: cleanedPlayers,
      gameState: {
        positions: cleanedPlayers.map(() => 0),
        turn: 0,
        dice: null,
        winner: null,
      },
    }));
  };

  const restartSamePlayers = () => {
    setAll((s) => ({
      ...s,
      gameState: {
        positions: s.players.map(() => 0),
        turn: 0,
        dice: null,
        winner: null,
      },
    }));
  };

  const endGameToSetup = () => {
    setAll((s) => ({ ...s, gameState: null, players: null }));
  };

  const setGameStateFn = (next) =>
    setAll((s) => ({
      ...s,
      gameState: typeof next === 'function' ? next(s.gameState) : next,
    }));

  if (!players || !gameState) {
    return (
      <Setup
        initialPlayers={players}
        onStart={startGame}
        challenges={challenges}
        onChangeChallenges={setChallenges}
      />
    );
  }

  return (
    <Game
      players={players}
      challenges={challenges}
      onChangeChallenges={setChallenges}
      gameState={gameState}
      onChangeGameState={setGameStateFn}
      onRestart={restartSamePlayers}
      onEndGame={endGameToSetup}
    />
  );
}

export default App;
