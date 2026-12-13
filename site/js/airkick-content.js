/* =========================================================================
 * AIRKICK CONTENT — 본사(에어킥) 공급 교육 콘텐츠 (모든 회원 도장 공통)
 * -------------------------------------------------------------------------
 * 구조:  분야(category) → 기술/과정(item) → 단계(step) → 영상(clips)
 *   video: 유튜브 주소 또는 ID. 비워두면 '영상 준비 중'으로 표시됩니다.
 * 운영 단계에서는 loadAirkickContent()를 AIRKICK ON API 호출로 교체합니다.
 * ========================================================================= */
(() => {
  const step = (id, ko, en, clips) => ({ id, title: { ko, en }, clips });
  const clip = (ko, en, tko, ten, video = "") => ({ title: { ko, en }, text: { ko: tko, en: ten }, video });

  const DEMO_STEPS = (name, d) => [
    step("main", name.ko, name.en, [clip(name.ko, name.en, d.main.ko, d.main.en)]),
    step("practice", "연습방법", "Practice", [clip("연습방법", "How to practice", d.practice.ko, d.practice.en)]),
    step("caution", "주의사항", "Cautions", [clip("주의사항", "Cautions", d.caution.ko, d.caution.en)]),
    step("apply", "활용(적용)", "Application", [clip("활용(적용)", "Application", d.apply.ko, d.apply.en)]),
  ];

  const CORE_STEPS = (n, body, basics) => [
    step("main", "메인영상", "Main video", [clip(`CORE ${n} 메인영상`, `CORE ${n} main video`,
      `CORE ${n} 과정 전체를 한 번에 보는 메인 영상입니다.\n\n먼저 전체 흐름을 보고, 몸만들기와 기본익히기 영상으로 한 단계씩 연습하세요.`,
      `The main video for the whole CORE ${n} course.\n\nWatch the full flow first, then practice step by step with the conditioning and fundamentals videos.`)]),
    step("body", "몸만들기", "Conditioning", body.map(([ko, en, tko, ten]) => clip(ko, en, tko, ten))),
    step("basics", "기본익히기", "Fundamentals", basics.map(([ko, en, tko, ten]) => clip(ko, en, tko, ten))),
  ];

  window.AIRKICK_CONTENT = {
    categories: [
      {
        id: "demo",
        name: { ko: "시범기술", en: "Demonstration Skills" },
        sub: "AIRKICK BREAKING",
        mark: "/site/assets/img/mark-demo.png",
        color: "#E63946",
        guide: {
          ko: "시범 기술을 잘하고 싶으면 반드시 익혀야 할 세 가지 기술",
          en: "Three skills you must master to excel at demonstration",
        },
        guideText: {
          ko: "아래 세 가지 기술은 모든 시범·격파 기술의 기초가 됩니다.\n각 기술은 ① 기술 영상 → ② 연습방법 → ③ 주의사항 → ④ 활용(적용) 순서로 학습합니다.",
          en: "These three skills are the foundation of every demonstration and breaking technique.\nEach is learned in order: ① Technique → ② Practice → ③ Cautions → ④ Application.",
        },
        items: [
          {
            id: "jump-front", name: { ko: "뛰어 앞차기", en: "Jumping Front Kick" },
            summary: { ko: "높이와 타이밍의 기본", en: "The basis of height and timing" },
            steps: DEMO_STEPS({ ko: "뛰어 앞차기", en: "Jumping Front Kick" }, {
              main: { ko: "도약과 동시에 무릎을 가슴까지 끌어올린 뒤, 가장 높은 지점에서 앞차기로 목표를 타격합니다.\n\n• 도움닫기 → 도약 → 무릎 당기기 → 차기 → 착지\n• 타격은 발바닥 앞꿈치(앞축)", en: "Jump and pull the knee to the chest, then strike with a front kick at the highest point.\n\n• Run-up → take-off → knee chamber → kick → landing\n• Strike with the ball of the foot" },
              practice: { ko: "1. 제자리에서 무릎 높이 올리기 20회\n2. 한 걸음 스텝 후 점프하며 무릎 당기기\n3. 미트를 허리 → 가슴 → 머리 높이로 점점 올리며 차기\n4. 도움닫기를 붙여 연속 3회", en: "1. Knee raises in place ×20\n2. One step, jump and pull the knee\n3. Kick a mitt raised from waist → chest → head height\n4. Add a run-up, 3 reps in a row" },
              caution: { ko: "• 착지할 때 무릎을 살짝 굽혀 충격을 흡수하세요.\n• 상체를 뒤로 젖히면 높이가 떨어지고 허리에 부담이 됩니다.\n• 반드시 매트 위에서, 충분한 스트레칭 후 연습하세요.", en: "• Bend your knees slightly on landing to absorb impact.\n• Leaning back reduces height and strains the lower back.\n• Always practice on mats after a full warm-up." },
              apply: { ko: "• 높이 격파: 보조자가 든 송판을 머리 위 높이에서 격파\n• 시범 오프닝: 팀 동시 뛰어 앞차기로 시작\n• 연속기 연결: 뛰어 앞차기 → 착지 → 돌려차기", en: "• High breaking: break a board held above head height\n• Demo opening: team jumps in sync\n• Combos: jumping front kick → land → roundhouse" },
            }),
          },
          {
            id: "spin-hook", name: { ko: "연속 뒤후려차기", en: "Consecutive Spinning Hook Kicks" },
            summary: { ko: "회전 축과 연결의 기본", en: "The basis of rotation and linking" },
            steps: DEMO_STEPS({ ko: "연속 뒤후려차기", en: "Consecutive Spinning Hook Kicks" }, {
              main: { ko: "몸을 회전시키며 뒤꿈치로 목표를 후려차고, 회전의 힘을 이어 다음 뒤후려차기로 연결합니다.\n\n• 시선이 먼저 돌고 몸이 따라갑니다.\n• 차는 다리는 쭉 펴서 큰 원을 그립니다.", en: "Spin and whip the target with the heel, then carry the rotation into the next hook kick.\n\n• The eyes turn first; the body follows.\n• Keep the kicking leg extended in a wide arc." },
              practice: { ko: "1. 제자리 회전 축 연습 (한 발 회전 10회)\n2. 단발 뒤후려차기 좌·우 각 10회\n3. 2연속 → 3연속으로 늘리기\n4. 미트 2개를 다른 높이에 두고 연속 타격", en: "1. Pivot drill on one foot ×10\n2. Single spinning hook kick ×10 each side\n3. Build from 2 to 3 in a row\n4. Strike two mitts at different heights" },
              caution: { ko: "• 회전 전 시선을 목표에 고정해 어지럼을 줄이세요.\n• 햄스트링과 고관절 워밍업을 충분히 하세요.\n• 주변 2m 이내에 사람이 없는지 확인하세요.", en: "• Spot the target to reduce dizziness.\n• Warm up hamstrings and hips thoroughly.\n• Keep a 2 m clear zone around you." },
              apply: { ko: "• 연속 격파: 두 방향 송판을 한 번의 흐름으로 격파\n• 다방향 시범: 원형 배치된 보조자 순서대로 격파\n• 공연 연출: 음악 비트에 맞춘 연속 회전", en: "• Combo breaking: two boards in one flowing motion\n• Multi-direction demo: break in a circle formation\n• Performance: spins timed to the music" },
            }),
          },
          {
            id: "tornado", name: { ko: "연속 돌개차기", en: "Consecutive Tornado Kicks" },
            summary: { ko: "공중 회전과 리듬의 기본", en: "The basis of aerial spin and rhythm" },
            steps: DEMO_STEPS({ ko: "연속 돌개차기", en: "Consecutive Tornado Kicks" }, {
              main: { ko: "회전하며 도약해 공중에서 돌려차기로 타격하고, 착지와 동시에 다음 돌개차기로 이어갑니다.\n\n• 세트업 스텝 → 회전 도약 → 공중 타격 → 착지 → 연결\n• 리듬을 일정하게 유지하는 것이 핵심입니다.", en: "Spin into a jump, strike with a roundhouse in the air, and flow straight into the next tornado kick on landing.\n\n• Setup step → spinning jump → aerial strike → land → link\n• A steady rhythm is the key." },
              practice: { ko: "1. 세트업 스텝만 반복 (박자 맞추기)\n2. 단발 돌개차기 미트 타격 10회\n3. 착지 후 바로 다음 스텝 연결 연습\n4. 3연속 돌개차기를 일정한 리듬으로", en: "1. Repeat the setup step on the beat\n2. Single tornado kick on a mitt ×10\n3. Link straight from landing into the next step\n4. Three tornado kicks in a steady rhythm" },
              caution: { ko: "• 착지하는 발끝 방향이 무릎과 같은 방향인지 확인하세요.\n• 연속 동작은 체력 소모가 크니 세트 사이에 충분히 쉬세요.\n• 넓은 공간을 확보하고 지도자 보조 아래 연습하세요.", en: "• Keep the landing toes aligned with the knee.\n• Combos are tiring — rest well between sets.\n• Clear plenty of space and train under supervision." },
              apply: { ko: "• 공중 연속 격파: 일렬로 선 송판 연속 격파\n• 시범 하이라이트 구간의 메인 기술\n• 자유품새 연속 발차기 구간으로 확장", en: "• Aerial combo breaking: boards in a line\n• The highlight move of a demo\n• Extends into freestyle poomsae kick sequences" },
            }),
          },
        ],
      },
      {
        id: "akform",
        name: { ko: "자유품새", en: "Freestyle Poomsae" },
        sub: "AK FORM",
        mark: "/site/assets/img/mark-freestyle.png",
        color: "#2F6BFF",
        about: {
          title: { ko: "AK FORM이란?", en: "What is AK FORM?" },
          phrases: [
            { ko: "자유품새를 위한 품새", en: "A form built for freestyle poomsae" },
            { ko: "짧게 외우고, 다양하게 배우고, 나만의 특기를 만드는 교육", en: "Memorize short, learn widely, build your own signature skill" },
            { ko: "입문자에서 국가대표 훈련까지의 토탈 프로그램", en: "A total program from beginners to national-team training" },
            { ko: "2024년부터 전 세계로 보급 (홍콩, 캐나다, 미국)", en: "Spreading worldwide since 2024 (Hong Kong, Canada, USA)" },
          ],
          video: "",   // AK FORM 소개 영상
        },
        items: [
          { id: "core1", name: { ko: "CORE 1", en: "CORE 1" }, mark: "/site/assets/img/mark-core.png",
            summary: { ko: "입문 · 기본 자세와 발차기", en: "Starter · stances and basic kicks" },
            steps: CORE_STEPS(1,
              [["유연성 스트레칭", "Flexibility stretch", "발차기 높이를 만드는 하체 유연성 루틴입니다.\n반동 없이 15초씩 유지하세요.", "A lower-body flexibility routine for kick height.\nHold each stretch 15s without bouncing."],
               ["기초 점프력", "Basic jumping power", "제자리 점프와 무릎 당기기로 점프 기초를 만듭니다.", "Build jumping basics with jumps and knee tucks."],
               ["코어 안정성", "Core stability", "플랭크·사이드 플랭크로 자세가 흔들리지 않는 몸통을 만듭니다.", "Planks and side planks for a stable torso."]],
              [["서기와 준비 자세", "Stances & ready position", "AK FORM의 기본 서기와 준비 자세를 익힙니다.", "Learn the basic AK FORM stances and ready position."],
               ["기본 발차기", "Basic kicks", "앞차기·옆차기·돌려차기를 정확한 자세로 연습합니다.", "Practice front, side and roundhouse kicks with correct form."],
               ["동작 연결", "Linking moves", "짧은 동작 묶음을 외워 하나의 흐름으로 연결합니다.", "Memorize short sets and link them into one flow."]]) },
          { id: "core2", name: { ko: "CORE 2", en: "CORE 2" }, mark: "/site/assets/img/mark-core.png",
            summary: { ko: "초·중급 · 회전과 뛰어 발차기", en: "Beginner–Intermediate · spins and jumping kicks" },
            steps: CORE_STEPS(2,
              [["순발력 훈련", "Explosiveness", "짧고 빠른 점프 반복으로 순발력을 키웁니다.", "Short, fast jump reps for explosive power."],
               ["회전 감각", "Rotation feel", "제자리 회전 드릴로 회전 축과 균형을 만듭니다.", "Spin drills to build axis and balance."],
               ["하체 근력", "Leg strength", "스쿼트·런지로 착지를 버티는 하체를 만듭니다.", "Squats and lunges for solid landings."]],
              [["회전 발차기", "Spinning kicks", "뒤차기·뒤후려차기를 AK FORM 리듬으로 익힙니다.", "Learn back and spinning hook kicks in AK FORM rhythm."],
               ["뛰어 발차기", "Jumping kicks", "뛰어 앞차기·뛰어 옆차기를 높이 있게 연습합니다.", "Jumping front and side kicks with height."],
               ["구간 구성", "Building sections", "배운 기술로 나만의 짧은 구간을 만들어 봅니다.", "Build your own short section with what you've learned."]]) },
          { id: "core3", name: { ko: "CORE 3", en: "CORE 3" }, mark: "/site/assets/img/mark-core.png",
            summary: { ko: "중·고급 · 아크로바틱과 작품 구성", en: "Intermediate–Advanced · acrobatics and routines" },
            steps: CORE_STEPS(3,
              [["체공력 훈련", "Air-time training", "공중에 머무는 시간을 늘리는 점프 훈련입니다.", "Jump training to increase air time."],
               ["아크로바틱 기초 체력", "Acrobatic conditioning", "어깨·코어·하체를 함께 쓰는 아크로바틱 준비 운동입니다.", "Shoulder, core and leg prep for acrobatics."],
               ["지구력 서킷", "Endurance circuit", "작품 한 편을 끝까지 소화하는 지구력을 만듭니다.", "Build stamina to finish a full routine."]],
              [["아크로바틱 기초", "Acrobatics basics", "반드시 지도자 보조 아래 매트 위에서 연습합니다.", "Always practice on mats with a spotter."],
               ["고난도 발차기", "Advanced kicks", "연속 발차기·공중 회전 발차기를 단계별로 익힙니다.", "Learn consecutive and aerial spinning kicks step by step."],
               ["작품 구성", "Routine building", "음악에 맞춰 나만의 특기를 살린 작품을 완성합니다.", "Complete a routine to music featuring your signature skill."]]) },
          { id: "pro", name: { ko: "PRO", en: "PRO" }, mark: "/site/assets/img/mark-pro.png", locked: true,
            summary: { ko: "선수·국가대표 훈련 과정 (준비 중)", en: "Athlete & national-team course (coming soon)" }, steps: [] },
        ],
      },
    ],
  };

  /* 2P 에어킥 협력 — 모든 회원 도장에 똑같이 보이는 본사 제공 사진·글.
     {short} = 도장 약칭, {dojang} = 도장명 으로 자동으로 바뀝니다. */
  window.AIRKICK_COLLAB = {
    signing: {
      image: "",
      title: { ko: "{short} × AIRKICK 협약", en: "{short} × AIRKICK Partnership" },
      text: { ko: "{dojang}은 에어킥 본사와 교육 협력을 맺은 AIRKICK ON 회원 도장입니다.",
              en: "{dojang} is an AIRKICK ON member dojang in an education partnership with AIRKICK HQ." },
    },
    posts: [
      { image: "", title: { ko: "에어킥 교육 콘텐츠 도입", en: "AIRKICK curriculum adopted" }, text: { ko: "진행 사진과 글이 등록될 예정입니다.", en: "Photos and story coming soon." } },
      { image: "", title: { ko: "시범단 합동 훈련", en: "Joint demonstration training" }, text: { ko: "진행 사진과 글이 등록될 예정입니다.", en: "Photos and story coming soon." } },
      { image: "", title: { ko: "AK FORM 지도자 교육", en: "AK FORM instructor course" }, text: { ko: "진행 사진과 글이 등록될 예정입니다.", en: "Photos and story coming soon." } },
    ],
  };

  window.loadAirkickContent = async function () {
    // TODO(AIRKICK ON 연동): return (await fetch("https://<airkick-on>/api/content")).json();
    return window.AIRKICK_CONTENT;
  };
})();
