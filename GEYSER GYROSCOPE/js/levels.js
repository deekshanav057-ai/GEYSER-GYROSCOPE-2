/**
 * G1264: GEYSER GYROSCOPE — 8 Distinct Playable Levels
 * Each sector features a unique visual palette, environmental mechanics,
 * obstacle layout, par time, star score thresholds, and completion rules.
 */
(function (global) {
  'use strict';

  const G1264 = (global.G1264 = global.G1264 || {});

  const LEVELS = [
    // =========================================================================
    // LEVEL 1 — GEOTHERMAL TRAINING GROUNDS
    // =========================================================================
    {
      id: 1,
      code: 'SECTOR 01',
      name: 'Geothermal Training Grounds',
      difficulty: 'EASY / TUTORIAL',
      description:
        'A calm subterranean calibration basin. Learn gyroscope momentum, platform stabilization, and geyser timing.',
      objective: 'Reach the green Extraction Dock while keeping platform stability above 0%.',
      tags: ['Interactive Tutorial', 'Tilting Decks', 'Steam Vents'],
      basinType: 'water',
      theme: {
        skyTop: '#0b141e',
        skyBot: '#152838',
        ridgeFar: '#101d2b',
        ridgeNear: '#162738',
        waterTop: '#0e4c64',
        waterBot: '#072230',
        accent: '#00e5ff'
      },
      worldWidth: 2150,
      start: { x: 140, y: 450 },
      finishX: 1940,
      parTime: 28,
      starThresholds: [2200, 3400, 4200],
      tempCyclePeriod: 0,
      waveInterval: 0,
      boostRechargeRate: 24,
      stabilityRecoveryRate: 4.5,
      tiltDrainMult: 0.9,
      platforms: [
        { x: 165, y: 485, w: 230, tiltable: false, isStart: true },
        { x: 435, y: 485, w: 230, tiltable: true, joltAmp: 0.35, joltSpeed: 1.1 },
        { x: 720, y: 475, w: 235, tiltable: true, joltAmp: 0.6, joltSpeed: 1.4, joltPhase: 1.0 },
        { x: 1030, y: 468, w: 210, tiltable: true, moveAxis: 'x', moveAmp: 48, moveSpeed: 1.05, joltAmp: 0.5, joltSpeed: 1.3 },
        { x: 1345, y: 460, w: 230, tiltable: true, joltAmp: 0.72, joltSpeed: 1.5 },
        { x: 1640, y: 455, w: 225, tiltable: true, joltAmp: 0.8, joltSpeed: 1.65, joltPhase: 2.0 },
        { x: 1940, y: 455, w: 260, tiltable: false, isFinish: true }
      ],
      geysers: [
        { x: 580, width: 42, maxHeight: 220, cyclePeriod: 6.2, warnTime: 2.1, activeTime: 1.4, phase: 0.8 },
        { x: 1495, width: 44, maxHeight: 230, cyclePeriod: 5.8, warnTime: 2.0, activeTime: 1.4, phase: 2.8 }
      ],
      vents: [
        { x: 1345, y: 590, dirX: 0, dirY: -1, range: 170, width: 55, cyclePeriod: 5.0, activeTime: 1.8, phase: 1.0, force: 190, torque: 0.65 }
      ],
      obstacles: [],
      tutorialSteps: [
        { minX: 0, maxX: 310, tag: 'TUTORIAL 1/4', text: 'Hold [D / →] to roll onto the stabilizer platform. Your rig weight tilts the deck!' },
        { minX: 310, maxX: 680, tag: 'TUTORIAL 2/4', text: 'Hold [W / ↑] to raise Gyro Power (RPM). High RPM steadies tilt and gives hover-glide over gaps.' },
        { minX: 680, maxX: 1200, tag: 'TUTORIAL 3/4', text: 'Press [SPACE] for Stabilization Boost — snaps tilted decks flat and shields steam bursts!' },
        { minX: 1200, maxX: 9999, tag: 'TUTORIAL 4/4', text: 'Wait out warning bubbles at geyser gaps, then cross to the green Extraction Dock.' }
      ]
    },

    // =========================================================================
    // LEVEL 2 — SPLIT-LANE CHALLENGE
    // =========================================================================
    {
      id: 2,
      code: 'SECTOR 02',
      name: 'Split-Lane Challenge',
      difficulty: 'EASY–MEDIUM',
      description:
        'Diverging upper and lower transit rails above active geothermal gaps. Choose your elevation and master alternating tilt rhythms.',
      objective: 'Navigate the split-lane sections, sync the junction checkpoint, and reach extraction.',
      tags: ['Split Upper/Lower Routes', 'Steam Lift Shaft', 'Moving Platforms'],
      basinType: 'water',
      theme: {
        skyTop: '#0f141e',
        skyBot: '#212230',
        ridgeFar: '#161b28',
        ridgeNear: '#1e2536',
        waterTop: '#165268',
        waterBot: '#092330',
        accent: '#ffaa2b'
      },
      worldWidth: 2450,
      start: { x: 135, y: 445 },
      finishX: 2250,
      parTime: 34,
      starThresholds: [2400, 3600, 4500],
      tempCyclePeriod: 0,
      waveInterval: 0,
      boostRechargeRate: 20,
      stabilityRecoveryRate: 3.4,
      tiltDrainMult: 1.15,
      platforms: [
        { x: 155, y: 480, w: 220, tiltable: false, isStart: true },
        // Junction split pad
        { x: 350, y: 495, w: 130, tiltable: true, joltAmp: 0.4, joltSpeed: 1.2 },
        // Upper Lane (elevated steam-rail)
        { x: 565, y: 315, w: 220, tiltable: true, joltAmp: 1.05, joltSpeed: 1.9, joltPhase: 0.3 },
        { x: 865, y: 315, w: 210, tiltable: true, moveAxis: 'x', moveAmp: 58, moveSpeed: 1.35, joltAmp: 1.25, joltSpeed: 2.3 },
        { x: 1175, y: 335, w: 215, tiltable: true, joltAmp: 1.1, joltSpeed: 1.8, joltPhase: 1.5 },
        // Lower Lane (heavy hydraulic rail)
        { x: 565, y: 475, w: 225, tiltable: true, joltAmp: 1.35, joltSpeed: 1.5, joltPhase: 1.2 },
        { x: 865, y: 460, w: 215, tiltable: true, moveAxis: 'y', moveAmp: 36, moveSpeed: 1.45, joltAmp: 1.35, joltSpeed: 1.7, joltPhase: 2.1 },
        { x: 1170, y: 450, w: 225, tiltable: true, joltAmp: 1.25, joltSpeed: 2.05 },
        // Rejoin bridge + Checkpoint
        { x: 1475, y: 445, w: 245, tiltable: true, joltAmp: 0.85, joltSpeed: 1.4 },
        // Second dual-rhythm stretch
        { x: 1770, y: 435, w: 205, tiltable: true, moveAxis: 'x', moveAmp: 46, moveSpeed: 1.55, joltAmp: 1.35, joltSpeed: 2.4 },
        { x: 2025, y: 438, w: 190, tiltable: true, joltAmp: 1.25, joltSpeed: 2.1, joltPhase: 1.0 },
        { x: 2260, y: 438, w: 240, tiltable: false, isFinish: true }
      ],
      checkpoints: [{ x: 1475, y: 410, label: 'JUNCTION SYNC' }],
      geysers: [
        { x: 715, width: 42, maxHeight: 210, cyclePeriod: 5.2, warnTime: 1.8, activeTime: 1.4, phase: 0.5 },
        { x: 1020, width: 42, maxHeight: 220, cyclePeriod: 5.4, warnTime: 1.8, activeTime: 1.4, phase: 2.6 },
        { x: 1320, width: 44, maxHeight: 260, cyclePeriod: 5.0, warnTime: 1.7, activeTime: 1.4, phase: 1.2 },
        { x: 1915, width: 44, maxHeight: 280, cyclePeriod: 4.8, warnTime: 1.6, activeTime: 1.5, phase: 0.2 }
      ],
      vents: [
        // Steam Lift at split junction: hold W for high power to ascend to Upper Lane, S to stay Low
        { x: 355, y: 520, dirX: 0, dirY: -1, range: 260, width: 96, cyclePeriod: 10, activeTime: 10, phase: 0, force: 320, isLift: true }
      ],
      obstacles: [],
      tutorialSteps: [
        { minX: 0, maxX: 430, tag: 'SPLIT LANE', text: 'In the cyan Steam Shaft, raise Power [W] to lift to the Upper Lane, or lower Power [S] for the Lower Lane!' }
      ]
    },

    // =========================================================================
    // LEVEL 3 — STEAM VENT MAZE
    // =========================================================================
    {
      id: 3,
      code: 'SECTOR 03',
      name: 'Steam Vent Maze',
      difficulty: 'MEDIUM',
      description:
        'A dense industrial conduit maze packed with alternating lateral steam jets, vertical lift shafts, and hydraulic piston crushers.',
      objective: 'Time the alternating steam vents and navigate the multi-tier maze to the exit.',
      tags: ['Alternating Steam Jets', 'Moving Crushers', 'Vertical Lift Shafts'],
      basinType: 'water',
      theme: {
        skyTop: '#0d131a',
        skyBot: '#18242c',
        ridgeFar: '#121b22',
        ridgeNear: '#1a2730',
        waterTop: '#164b5a',
        waterBot: '#091f28',
        accent: '#00e5ff'
      },
      worldWidth: 2620,
      start: { x: 130, y: 475 },
      finishX: 2430,
      parTime: 40,
      starThresholds: [2600, 3900, 4800],
      tempCyclePeriod: 0,
      waveInterval: 0,
      boostRechargeRate: 19,
      stabilityRecoveryRate: 3.0,
      tiltDrainMult: 1.25,
      platforms: [
        { x: 145, y: 510, w: 210, tiltable: false, isStart: true },
        { x: 405, y: 510, w: 220, tiltable: true, joltAmp: 1.0, joltSpeed: 1.7 },
        // Lift shaft 1 -> upper tier
        { x: 640, y: 495, w: 150, tiltable: true, joltAmp: 0.7, joltSpeed: 1.3 },
        { x: 845, y: 345, w: 215, tiltable: true, joltAmp: 1.15, joltSpeed: 1.9 },
        { x: 1120, y: 345, w: 215, tiltable: true, joltAmp: 1.2, joltSpeed: 2.2, joltPhase: 1.1 },
        // Drop to middle maze checkpoint
        { x: 1375, y: 430, w: 220, tiltable: true, joltAmp: 0.9, joltSpeed: 1.5 },
        // Lower corridor under crusher
        { x: 1650, y: 510, w: 230, tiltable: true, joltAmp: 1.35, joltSpeed: 2.0 },
        // Lift shaft 2 -> exit tier
        { x: 1920, y: 500, w: 165, tiltable: true, joltAmp: 0.85, joltSpeed: 1.4 },
        { x: 2145, y: 355, w: 225, tiltable: true, moveAxis: 'x', moveAmp: 42, moveSpeed: 1.4, joltAmp: 1.25, joltSpeed: 2.2 },
        { x: 2430, y: 360, w: 240, tiltable: false, isFinish: true }
      ],
      checkpoints: [{ x: 1375, y: 400, label: 'CONDUIT CHECKPOINT' }],
      geysers: [
        { x: 1510, width: 42, maxHeight: 240, cyclePeriod: 5.0, warnTime: 1.7, activeTime: 1.4, phase: 0.7 },
        { x: 2285, width: 42, maxHeight: 330, cyclePeriod: 4.8, warnTime: 1.7, activeTime: 1.4, phase: 2.1 }
      ],
      vents: [
        // Lift Shaft 1
        { x: 645, y: 525, dirX: 0, dirY: -1, range: 260, width: 96, cyclePeriod: 10, activeTime: 10, phase: 0, force: 340, isLift: true },
        // Alternating lateral pushers on upper tier
        { x: 740, y: 300, dirX: 1, dirY: 0, range: 230, width: 52, cyclePeriod: 4.2, activeTime: 1.8, phase: 0, force: 320, torque: 1.1 },
        { x: 1225, y: 300, dirX: -1, dirY: 0, range: 230, width: 52, cyclePeriod: 4.2, activeTime: 1.8, phase: 2.1, force: 320, torque: 1.1 },
        // Lift Shaft 2
        { x: 1925, y: 525, dirX: 0, dirY: -1, range: 265, width: 100, cyclePeriod: 10, activeTime: 10, phase: 0, force: 360, isLift: true },
        // Lower steam blast
        { x: 1650, y: 610, dirX: 0, dirY: -1, range: 175, width: 60, cyclePeriod: 4.0, activeTime: 1.6, phase: 1.4, force: 290, torque: 1.25 }
      ],
      obstacles: [
        { x: 980, y: 255, w: 42, h: 74, axis: 'y', amp: 65, speed: 2.1, phase: 0 },
        { x: 1650, y: 410, w: 44, h: 72, axis: 'y', amp: 68, speed: 2.35, phase: 1.5 }
      ],
      tutorialSteps: [
        { minX: 0, maxX: 520, tag: 'VENT MAZE', text: 'Time horizontal steam jets and hold [W] in cyan Lift Shafts to climb into upper conduits.' }
      ]
    },

    // =========================================================================
    // LEVEL 4 — THE TEMPERATURE SHIFT
    // =========================================================================
    {
      id: 4,
      code: 'SECTOR 04',
      name: 'The Temperature Shift',
      difficulty: 'MEDIUM',
      description:
        'Alternating superheated Expansion and cryogenic Contraction chambers alter platform stiffness and gyroscope thermal load.',
      objective: 'Manage gyro power across hot and cold thermal zones without overheating or stalling.',
      tags: ['Hot Expansion Zones', 'Cold Contraction Zones', 'Thermal Management'],
      basinType: 'water',
      theme: {
        skyTop: '#16121b',
        skyBot: '#291c22',
        ridgeFar: '#1e1620',
        ridgeNear: '#2b1e25',
        waterTop: '#31546b',
        waterBot: '#132333',
        accent: '#ff7b1c'
      },
      worldWidth: 2680,
      start: { x: 135, y: 440 },
      finishX: 2490,
      parTime: 38,
      starThresholds: [2700, 4100, 5000],
      tempCyclePeriod: 0,
      waveInterval: 0,
      boostRechargeRate: 18,
      stabilityRecoveryRate: 2.8,
      tiltDrainMult: 1.3,
      tempZones: [
        { x1: 360, x2: 960, tempType: 'hot', label: 'EXPANSION ZONE (+410°C)' },
        { x1: 1010, x2: 1650, tempType: 'cold', label: 'CONTRACTION ZONE (120°C)' },
        { x1: 1700, x2: 2300, tempType: 'hot', label: 'EXPANSION ZONE (+410°C)' }
      ],
      platforms: [
        { x: 150, y: 475, w: 220, tiltable: false, isStart: true },
        // Hot Zone 1 (lower stiffness, springier)
        { x: 425, y: 475, w: 220, tiltable: true, stiffness: 2.0, joltAmp: 1.15, joltSpeed: 2.1 },
        { x: 705, y: 465, w: 215, tiltable: true, stiffness: 1.9, moveAxis: 'y', moveAmp: 36, moveSpeed: 1.4, joltAmp: 1.25, joltSpeed: 2.3 },
        // Neutral divider + checkpoint
        { x: 985, y: 465, w: 170, tiltable: false },
        // Cold Zone (stiff platforms, sharper jolts -> need high W power!)
        { x: 1235, y: 460, w: 210, tiltable: true, stiffness: 3.1, joltAmp: 1.55, joltSpeed: 2.2 },
        { x: 1515, y: 455, w: 210, tiltable: true, stiffness: 3.2, moveAxis: 'x', moveAmp: 46, moveSpeed: 1.5, joltAmp: 1.6, joltSpeed: 2.5, joltPhase: 1.3 },
        // Hot Zone 2
        { x: 1825, y: 450, w: 205, tiltable: true, stiffness: 2.0, joltAmp: 1.4, joltSpeed: 2.4 },
        { x: 2110, y: 445, w: 205, tiltable: true, stiffness: 2.0, joltAmp: 1.45, joltSpeed: 2.5, joltPhase: 2.0 },
        { x: 2470, y: 445, w: 250, tiltable: false, isFinish: true }
      ],
      checkpoints: [{ x: 985, y: 440, label: 'THERMAL AIRLOCK' }],
      geysers: [
        { x: 565, width: 42, maxHeight: 260, cyclePeriod: 4.8, warnTime: 1.6, activeTime: 1.4, phase: 0.4 },
        { x: 1375, width: 42, maxHeight: 265, cyclePeriod: 4.6, warnTime: 1.6, activeTime: 1.4, phase: 2.1 },
        { x: 1965, width: 44, maxHeight: 280, cyclePeriod: 4.4, warnTime: 1.5, activeTime: 1.4, phase: 1.0 },
        { x: 2265, width: 44, maxHeight: 280, cyclePeriod: 4.5, warnTime: 1.5, activeTime: 1.4, phase: 2.7 }
      ],
      vents: [
        { x: 705, y: 600, dirX: 0, dirY: -1, range: 190, width: 60, cyclePeriod: 4.2, activeTime: 1.7, phase: 0.8, force: 260, torque: 1.15 },
        { x: 1825, y: 600, dirX: 0, dirY: -1, range: 195, width: 60, cyclePeriod: 4.0, activeTime: 1.7, phase: 2.0, force: 280, torque: 1.25 }
      ],
      obstacles: [
        { x: 1515, y: 345, w: 42, h: 68, axis: 'y', amp: 58, speed: 2.2, phase: 0.4 }
      ],
      tutorialSteps: [
        { minX: 350, maxX: 950, tag: 'HOT EXPANSION', text: 'HOT ZONE: Reduce Power [S] below 76% when safe to prevent thermal overload!' },
        { minX: 1000, maxX: 1650, tag: 'COLD CONTRACTION', text: 'COLD ZONE: Crank Power [W] above 55% to overcome stiff contraction jolts!' }
      ]
    },

    // =========================================================================
    // LEVEL 5 — ERUPTION CORRIDOR
    // =========================================================================
    {
      id: 5,
      code: 'SECTOR 05',
      name: 'Eruption Corridor',
      difficulty: 'MEDIUM–HARD',
      description:
        'A volatile volcanic trench where bridge spans periodically submerge into magma under rhythmic geyser eruptions and pressure waves.',
      objective: 'Cross the collapsing bridge sequence before the 75s eruption lockdown seals the exit.',
      tags: ['Submerging Bridges', 'Countdown Eruptions', 'Pressure Waves'],
      basinType: 'lava',
      theme: {
        skyTop: '#1c0c0d',
        skyBot: '#381512',
        ridgeFar: '#261010',
        ridgeNear: '#331412',
        waterTop: '#ff5114',
        waterBot: '#8f1400',
        accent: '#ff6a1a'
      },
      worldWidth: 2780,
      start: { x: 130, y: 425 },
      finishX: 2590,
      parTime: 42,
      eruptionDeadline: 75,
      starThresholds: [2900, 4300, 5400],
      tempCyclePeriod: 0,
      waveInterval: 8.5,
      waveStrength: 1.65,
      boostRechargeRate: 18,
      stabilityRecoveryRate: 2.5,
      tiltDrainMult: 1.35,
      platforms: [
        { x: 145, y: 460, w: 215, tiltable: false, isStart: true },
        { x: 420, y: 460, w: 205, tiltable: true, joltAmp: 1.25, joltSpeed: 2.0 },
        // Submerging bridge 1
        { x: 690, y: 455, w: 205, tiltable: true, joltAmp: 1.1, joltSpeed: 1.8, submergeCycle: 7.4, submergePhase: 0.5, submergeDuration: 2.2 },
        { x: 955, y: 450, w: 215, tiltable: true, moveAxis: 'x', moveAmp: 30, moveSpeed: 1.5, joltAmp: 1.35, joltSpeed: 2.3 },
        // Safe mid-corridor anchor + checkpoint
        { x: 1245, y: 445, w: 190, tiltable: false },
        // Submerging bridge 2 & 3 (staggered phases!)
        { x: 1510, y: 445, w: 190, tiltable: true, joltAmp: 1.35, joltSpeed: 2.2, submergeCycle: 7.2, submergePhase: 3.4, submergeDuration: 2.1 },
        { x: 1785, y: 440, w: 195, tiltable: true, joltAmp: 1.4, joltSpeed: 2.4, submergeCycle: 7.2, submergePhase: 0.2, submergeDuration: 2.1 },
        { x: 2065, y: 435, w: 200, tiltable: true, moveAxis: 'y', moveAmp: 38, moveSpeed: 1.65, joltAmp: 1.45, joltSpeed: 2.5 },
        { x: 2325, y: 435, w: 175, tiltable: true, joltAmp: 1.35, joltSpeed: 2.3 },
        { x: 2590, y: 435, w: 245, tiltable: false, isFinish: true }
      ],
      checkpoints: [{ x: 1245, y: 420, label: 'CORRIDOR ANCHOR' }],
      geysers: [
        { x: 555, width: 46, maxHeight: 295, cyclePeriod: 4.8, warnTime: 1.9, activeTime: 1.5, phase: 0.3 },
        { x: 1105, width: 46, maxHeight: 300, cyclePeriod: 4.5, warnTime: 1.8, activeTime: 1.5, phase: 1.9 },
        { x: 1645, width: 46, maxHeight: 310, cyclePeriod: 4.6, warnTime: 1.8, activeTime: 1.5, phase: 2.8 },
        { x: 2200, width: 46, maxHeight: 315, cyclePeriod: 4.4, warnTime: 1.7, activeTime: 1.5, phase: 0.9 }
      ],
      vents: [
        { x: 420, y: 590, dirX: 0, dirY: -1, range: 190, width: 58, cyclePeriod: 4.4, activeTime: 1.6, phase: 1.1, force: 290, torque: 1.25 }
      ],
      obstacles: [
        { x: 1925, y: 335, w: 42, h: 72, axis: 'y', amp: 60, speed: 2.4, phase: 0.8 }
      ],
      tutorialSteps: [
        { minX: 0, maxX: 700, tag: 'ERUPTION ALERT', text: 'Warning tremors signal collapsing decks! Use [SPACE] Boost to shield incoming Pressure Waves.' }
      ]
    },

    // =========================================================================
    // LEVEL 6 — DUAL GYROSCOPE SYSTEM
    // =========================================================================
    {
      id: 6,
      code: 'SECTOR 06',
      name: 'Dual Gyroscope System',
      difficulty: 'HARD',
      description:
        'Two independent reactor gyro-platforms (Alpha & Beta) sustain synchronized pressure waves across the industrial bay.',
      objective: 'Alternate link targets [TAB / Click Badge] to keep both Alpha & Beta stable while crossing to extraction.',
      tags: ['Dual Gyro Targets', 'Synchronized Waves', 'Target Switching'],
      hasDualGyro: true,
      basinType: 'water',
      theme: {
        skyTop: '#09131d',
        skyBot: '#122236',
        ridgeFar: '#0e1928',
        ridgeNear: '#142336',
        waterTop: '#0d4e6b',
        waterBot: '#061f2e',
        accent: '#00e5ff'
      },
      worldWidth: 2700,
      start: { x: 130, y: 440 },
      finishX: 2430,
      parTime: 45,
      starThresholds: [3200, 4700, 5800],
      tempCyclePeriod: 0,
      waveInterval: 7.4,
      waveStrength: 1.75,
      boostRechargeRate: 21,
      stabilityRecoveryRate: 2.6,
      tiltDrainMult: 1.35,
      platforms: [
        { x: 145, y: 475, w: 210, tiltable: false, isStart: true },
        { x: 425, y: 475, w: 215, tiltable: true, gyroTag: 'alpha', joltAmp: 1.2, joltSpeed: 1.9 },
        { x: 715, y: 478, w: 220, tiltable: true, gyroTag: 'beta', moveAxis: 'y', moveAmp: 22, moveSpeed: 1.35, joltAmp: 1.3, joltSpeed: 2.1, joltPhase: 1.2 },
        { x: 1005, y: 460, w: 215, tiltable: true, gyroTag: 'alpha', moveAxis: 'x', moveAmp: 30, moveSpeed: 1.4, joltAmp: 1.35, joltSpeed: 2.2 },
        { x: 1300, y: 455, w: 235, tiltable: false },
        { x: 1585, y: 455, w: 225, tiltable: true, gyroTag: 'beta', joltAmp: 1.4, joltSpeed: 2.3 },
        { x: 1875, y: 445, w: 215, tiltable: true, gyroTag: 'alpha', moveAxis: 'y', moveAmp: 40, moveSpeed: 1.5, joltAmp: 1.45, joltSpeed: 2.4, joltPhase: 0.7 },
        { x: 2165, y: 445, w: 215, tiltable: true, gyroTag: 'beta', moveAxis: 'x', moveAmp: 25, moveSpeed: 1.5, joltAmp: 1.4, joltSpeed: 2.3 },
        { x: 2430, y: 445, w: 250, tiltable: false, isFinish: true }
      ],
      checkpoints: [{ x: 1300, y: 430, label: 'DUAL REACTOR RELAY' }],
      geysers: [
        { x: 570, width: 42, maxHeight: 265, cyclePeriod: 5.0, warnTime: 1.8, activeTime: 1.4, phase: 0.5 },
        { x: 1150, width: 42, maxHeight: 270, cyclePeriod: 4.8, warnTime: 1.8, activeTime: 1.4, phase: 2.1 },
        { x: 1730, width: 44, maxHeight: 280, cyclePeriod: 4.6, warnTime: 1.7, activeTime: 1.4, phase: 1.0 },
        { x: 2340, width: 44, maxHeight: 290, cyclePeriod: 4.5, warnTime: 1.7, activeTime: 1.4, phase: 2.6 }
      ],
      vents: [
        { x: 860, y: 600, dirX: 0, dirY: -1, range: 190, width: 58, cyclePeriod: 4.5, activeTime: 1.6, phase: 0.8, force: 275, torque: 1.2 },
        { x: 2020, y: 600, dirX: 0, dirY: -1, range: 190, width: 58, cyclePeriod: 4.2, activeTime: 1.6, phase: 2.1, force: 285, torque: 1.3 }
      ],
      obstacles: [
        { x: 1585, y: 345, w: 40, h: 66, axis: 'y', amp: 56, speed: 2.15, phase: 0.3 }
      ],
      tutorialSteps: [
        { minX: 0, maxX: 650, tag: 'DUAL GYRO', text: 'Press [TAB / E] or click the Dual Link HUD badge to switch active stabilization between ALPHA & BETA!' }
      ]
    },

    // =========================================================================
    // LEVEL 7 — THE UNSTABLE BASIN
    // =========================================================================
    {
      id: 7,
      code: 'SECTOR 07',
      name: 'The Unstable Basin',
      difficulty: 'VERY HARD',
      description:
        'A chaotic deep-crust basin combining global thermal shifts, traveling pressure waves, seismic jolts, and narrow recovery ledges.',
      objective: 'Survive the combined thermal/pressure gauntlet without letting stability hit zero.',
      tags: ['Global Thermal Cycles', 'Seismic Jolts', 'Narrow Bridges', 'Low Recovery'],
      basinType: 'lava',
      theme: {
        skyTop: '#190c14',
        skyBot: '#33161b',
        ridgeFar: '#241118',
        ridgeNear: '#2f151b',
        waterTop: '#ff4814',
        waterBot: '#821100',
        accent: '#ff8a1f'
      },
      worldWidth: 3000,
      start: { x: 130, y: 440 },
      finishX: 2810,
      parTime: 50,
      starThresholds: [3600, 5200, 6500],
      tempCyclePeriod: 12.0,
      waveInterval: 6.4,
      waveStrength: 2.05,
      randomJoltInterval: 3.6,
      randomJoltForce: 1.65,
      boostRechargeRate: 17,
      stabilityRecoveryRate: 1.0,
      tiltDrainMult: 1.5,
      platforms: [
        { x: 145, y: 475, w: 205, tiltable: false, isStart: true },
        { x: 405, y: 470, w: 175, tiltable: true, narrow: true, joltAmp: 1.45, joltSpeed: 2.3 },
        { x: 665, y: 455, w: 185, tiltable: true, moveAxis: 'x', moveAmp: 46, moveSpeed: 1.6, joltAmp: 1.5, joltSpeed: 2.5 },
        { x: 945, y: 450, w: 185, tiltable: true, narrow: true, joltAmp: 1.55, joltSpeed: 2.6, joltPhase: 1.2 },
        { x: 1205, y: 468, w: 195, tiltable: true, moveAxis: 'y', moveAmp: 24, moveSpeed: 1.65, joltAmp: 1.5, joltSpeed: 2.4 },
        { x: 1480, y: 455, w: 200, tiltable: false },
        { x: 1730, y: 455, w: 195, tiltable: true, narrow: true, submergeCycle: 8.6, submergePhase: 2.8, submergeDuration: 2.0, joltAmp: 1.55, joltSpeed: 2.5 },
        { x: 2010, y: 435, w: 180, tiltable: true, moveAxis: 'x', moveAmp: 46, moveSpeed: 1.75, joltAmp: 1.65, joltSpeed: 2.7 },
        { x: 2295, y: 430, w: 165, tiltable: true, narrow: true, joltAmp: 1.6, joltSpeed: 2.7, joltPhase: 2.1 },
        { x: 2545, y: 430, w: 170, tiltable: true, joltAmp: 1.5, joltSpeed: 2.4 },
        { x: 2810, y: 430, w: 235, tiltable: false, isFinish: true }
      ],
      checkpoints: [{ x: 1480, y: 420, label: 'BASIN RELAY' }],
      geysers: [
        { x: 530, width: 46, maxHeight: 300, cyclePeriod: 4.4, warnTime: 1.65, activeTime: 1.5, phase: 0.4 },
        { x: 805, width: 46, maxHeight: 310, cyclePeriod: 4.5, warnTime: 1.65, activeTime: 1.5, phase: 2.1 },
        { x: 1080, width: 46, maxHeight: 315, cyclePeriod: 4.3, warnTime: 1.6, activeTime: 1.5, phase: 1.0 },
        { x: 1880, width: 46, maxHeight: 320, cyclePeriod: 4.3, warnTime: 1.6, activeTime: 1.5, phase: 2.6 },
        { x: 2425, width: 46, maxHeight: 325, cyclePeriod: 4.1, warnTime: 1.55, activeTime: 1.5, phase: 0.7 }
      ],
      vents: [
        { x: 945, y: 600, dirX: 0, dirY: -1, range: 200, width: 60, cyclePeriod: 4.0, activeTime: 1.6, phase: 0.5, force: 310, torque: 1.35 },
        { x: 2150, y: 310, dirX: 1, dirY: 0, range: 210, width: 55, cyclePeriod: 4.2, activeTime: 1.6, phase: 1.7, force: 320, torque: 1.3 }
      ],
      obstacles: [
        { x: 1205, y: 335, w: 42, h: 68, axis: 'y', amp: 58, speed: 2.45, phase: 0.2 },
        { x: 2295, y: 320, w: 42, h: 68, axis: 'y', amp: 58, speed: 2.6, phase: 1.5 }
      ]
    },

    // =========================================================================
    // LEVEL 8 — THE FINAL ERUPTION (BOSS CHALLENGE)
    // =========================================================================
    {
      id: 8,
      code: 'SECTOR 08',
      name: 'The Final Eruption',
      difficulty: 'EXTREME / BOSS',
      description:
        'Heart of the G1264 caldera. Cross the erupting approach, stabilize the Central Geothermal Gyroscope Core, and outrun the final magma surge.',
      objective: '1) Reach the Central Boss Core  2) Stabilize Core to 100%  3) Reach the Ultimate Extraction Platform!',
      tags: ['3-Stage Boss Sequence', 'Central Gyro Core', 'Magma Surge Escape'],
      basinType: 'lava',
      theme: {
        skyTop: '#1f0808',
        skyBot: '#46120c',
        ridgeFar: '#2c0d0b',
        ridgeNear: '#3b110d',
        waterTop: '#ff430a',
        waterBot: '#7a0d00',
        accent: '#ffaa2b'
      },
      worldWidth: 3280,
      start: { x: 130, y: 440 },
      finishX: 3090,
      parTime: 65,
      starThresholds: [4500, 6200, 7800],
      tempCyclePeriod: 11.0,
      waveInterval: 6.2,
      waveStrength: 2.15,
      randomJoltInterval: 3.4,
      randomJoltForce: 1.75,
      boostRechargeRate: 20,
      stabilityRecoveryRate: 1.4,
      tiltDrainMult: 1.5,
      boss: {
        coreX: 1750,
        coreY: 280
      },
      platforms: [
        // Stage 1: Approach
        { x: 145, y: 475, w: 200, tiltable: false, isStart: true },
        { x: 405, y: 470, w: 180, tiltable: true, joltAmp: 1.5, joltSpeed: 2.4 },
        { x: 670, y: 460, w: 185, tiltable: true, submergeCycle: 7.0, submergePhase: 0.8, submergeDuration: 2.0, joltAmp: 1.4, joltSpeed: 2.3 },
        { x: 945, y: 455, w: 185, tiltable: true, moveAxis: 'x', moveAmp: 46, moveSpeed: 1.75, joltAmp: 1.6, joltSpeed: 2.6 },
        { x: 1230, y: 450, w: 175, tiltable: true, narrow: true, joltAmp: 1.6, joltSpeed: 2.7, joltPhase: 1.4 },
        { x: 1475, y: 445, w: 155, tiltable: true, joltAmp: 1.4, joltSpeed: 2.3 },
        // Stage 2: Central Geothermal Gyroscope Boss Pad
        { x: 1750, y: 440, w: 330, tiltable: true, isBossPad: true, stiffness: 2.3, joltAmp: 1.25, joltSpeed: 2.1 },
        // Stage 3: Extraction Escape Bridge (level & stepped smoothly with lift assist)
        { x: 2060, y: 440, w: 185, tiltable: true, joltAmp: 1.5, joltSpeed: 2.5 },
        { x: 2320, y: 432, w: 190, tiltable: true, moveAxis: 'x', moveAmp: 42, moveSpeed: 1.8, joltAmp: 1.6, joltSpeed: 2.7 },
        { x: 2585, y: 428, w: 180, tiltable: true, narrow: true, joltAmp: 1.65, joltSpeed: 2.8 },
        { x: 2835, y: 425, w: 180, tiltable: true, joltAmp: 1.5, joltSpeed: 2.5 },
        { x: 3090, y: 425, w: 250, tiltable: false, isFinish: true }
      ],
      checkpoints: [{ x: 1750, y: 415, label: 'CENTRAL CORE PAD' }],
      geysers: [
        { x: 535, width: 46, maxHeight: 315, cyclePeriod: 4.3, warnTime: 1.6, activeTime: 1.5, phase: 0.2 },
        { x: 805, width: 46, maxHeight: 320, cyclePeriod: 4.2, warnTime: 1.6, activeTime: 1.5, phase: 1.9 },
        { x: 1095, width: 46, maxHeight: 325, cyclePeriod: 4.1, warnTime: 1.55, activeTime: 1.5, phase: 2.8 },
        { x: 2190, width: 46, maxHeight: 310, cyclePeriod: 4.0, warnTime: 1.5, activeTime: 1.4, phase: 0.7 },
        { x: 2710, width: 46, maxHeight: 300, cyclePeriod: 4.0, warnTime: 1.5, activeTime: 1.4, phase: 2.2 }
      ],
      vents: [
        { x: 1230, y: 595, dirX: 0, dirY: -1, range: 205, width: 62, cyclePeriod: 3.9, activeTime: 1.6, phase: 0.8, force: 320, torque: 1.35 },
        { x: 2585, y: 540, dirX: 0, dirY: -1, range: 240, width: 62, cyclePeriod: 3.8, activeTime: 1.5, phase: 1.7, force: 320, torque: 1.4 }
      ],
      obstacles: [
        { x: 1355, y: 340, w: 42, h: 68, axis: 'y', amp: 58, speed: 2.5, phase: 0.5 },
        { x: 2450, y: 265, w: 42, h: 66, axis: 'y', amp: 56, speed: 2.65, phase: 1.2 }
      ],
      tutorialSteps: [
        { minX: 1580, maxX: 1930, tag: 'CORE BOSS', text: 'Hold position on the Central Core Pad! Use [A/D], [W], and [SPACE] to keep the Boss Gyroscope level until Charge hits 100%!' }
      ]
    }
  ];

  G1264.LEVELS = LEVELS;
})(window);
