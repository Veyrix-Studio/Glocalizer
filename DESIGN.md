---
name: Glocalizer
description: 이모티콘 그림이 가장 화려한 색이 되는 흰 작업대
colors:
  ink: "#111111"
  on-ink: "#ffffff"
  sub: "#636363"
  canvas: "#ffffff"
  mat: "#f4f4f4"
  hover: "#f7f7f7"
  track: "#efefef"
  thumb: "#ffffff"
  line: "#e5e5e5"
  state: "#22c55e"
  state-text: "#15803d"
  warn: "#a34a07"
  danger: "#b42318"
  ink-dark: "#f4f4f4"
  on-ink-dark: "#111111"
  sub-dark: "#a6a6a6"
  canvas-dark: "#111111"
  raised-dark: "#1b1b1b"
  mat-dark: "#ececec"
  hover-dark: "#1c1c1c"
  track-dark: "#1f1f1f"
  thumb-dark: "#3a3a3a"
  line-dark: "#303030"
  state-text-dark: "#4ade80"
  warn-dark: "#f5a45b"
  danger-dark: "#ff9d92"
typography:
  hero:
    fontFamily: "Pretendard Variable, system-ui, sans-serif"
    fontSize: "64px"
    fontWeight: 600
    lineHeight: 1.22
    letterSpacing: "-0.04em"
  hero-mobile:
    fontFamily: "Pretendard Variable, system-ui, sans-serif"
    fontSize: "36px"
    fontWeight: 600
    lineHeight: 1.22
    letterSpacing: "-0.04em"
  section:
    fontFamily: "Pretendard Variable, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1.28
    letterSpacing: "-0.035em"
  section-mobile:
    fontFamily: "Pretendard Variable, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.28
    letterSpacing: "-0.035em"
  page:
    fontFamily: "Pretendard Variable, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "-0.035em"
  page-mobile:
    fontFamily: "Pretendard Variable, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Pretendard Variable, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 650
    lineHeight: 1.5
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Pretendard Variable, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "-0.015em"
  control:
    fontFamily: "Pretendard Variable, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 550
    lineHeight: 1.5
    letterSpacing: "-0.015em"
  meta:
    fontFamily: "Pretendard Variable, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "-0.015em"
  fine:
    fontFamily: "Pretendard Variable, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "-0.015em"
rounded:
  inner: "9px"
  small: "12px"
  control: "14px"
  thumb: "16px"
  panel: "20px"
  stage: "28px"
  full: "99px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "28px"
  3xl: "40px"
  section-mobile: "72px"
  section: "120px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-ink}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "48px"
  button-secondary-hover:
    backgroundColor: "{colors.hover}"
  button-small:
    typography: "{typography.meta}"
    rounded: "{rounded.small}"
    padding: "0 14px"
    height: "44px"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.on-ink}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    height: "48px"
  icon-button:
    textColor: "{colors.sub}"
    rounded: "{rounded.small}"
    size: "44px"
  input:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "48px"
  option:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "8px 16px"
    height: "60px"
  chip:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.small}"
    padding: "0 14px"
    height: "44px"
  segment:
    backgroundColor: "{colors.track}"
    textColor: "{colors.sub}"
    typography: "{typography.meta}"
    rounded: "{rounded.small}"
    padding: "3px"
  segment-selected:
    backgroundColor: "{colors.thumb}"
    textColor: "{colors.ink}"
    rounded: "{rounded.inner}"
  thumbnail:
    backgroundColor: "{colors.mat}"
    rounded: "{rounded.thumb}"
    padding: "22px"
  popover:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
  dialog:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "24px"
    width: "420px"
  badge:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-ink}"
    rounded: "{rounded.full}"
    padding: "3px 8px"
    height: "24px"
---

# Design System: Glocalizer

> v1 초안 (2026-12-31). 값은 시안(`docs/redesign/mockups/`)에서 쟀다. 색, 글자, 모서리, 버튼은 실제 코드(`frontend/src/styles/tokens.css`, `components/buttonClass.ts`)에 들어갔다. 헤더, 로그인, 대시보드, 보관함도 이 문서대로 만들었다. 나머지 화면의 배치는 아직 옛 구조다.
> 제품 설명과 용어는 `PRODUCT.md`에 있다. 이 문서와 옛 문서가 다르면 이 문서를 따른다.

## Overview

**Creative North Star: "흰 작업대"**

작가의 책상처럼 바탕은 비어 있고 그림만 색을 가진다. 화면은 흰색, 검정, 회색으로 조용히 있고, 이모티콘이 늘 가장 화려하다. 초록은 지금 고른 것과 끝난 것을 알릴 때만 켜진다.

한 화면에는 제목 하나와 가장 중요한 일 하나를 둔다. 나누는 일은 상자보다 여백이 먼저 한다. 상자는 누를 수 있거나 그림을 받칠 때만 쓴다.

첫인상을 맡는 랜딩과 로그인에서는 조금 더 표현한다. 랜딩 첫 화면의 옅은 그레인 배경과 앱 창, 로그인의 타일 햄스터가 그 자리다. 작업 화면으로는 가져오지 않는다.

**Key Characteristics:**
- 흰 바탕, 검정 주요 버튼, 옅은 테두리의 흰 보조 버튼
- 초록은 상태에만
- 연회색 받침 위의 이모티콘
- 작업 화면에는 그림자가 거의 없음
- 휴대폰, 태블릿, PC에서 같은 일을 끝낼 수 있음

## Colors

무채색 바탕에 상태를 알리는 색 세 가지만 더한다.

### Primary
- **먹색** (`ink`): 주요 버튼, 제목, 본문, 작은 배지. 다크에서는 `ink-dark`로 뒤집혀 주요 버튼이 밝은 바탕에 검정 글자가 된다.

### Secondary
- **켜진 초록** (`state`): 선택 테두리, 진행 막대, 완료 표시, 캔버스 선택 상자. 글자에는 쓰지 않는다.
- **글자 초록** (`state-text`): 완료 문구와 체크 아이콘. 다크에서는 `state-text-dark`.

### Tertiary
- **확인 주황** (`warn`): 작가가 한 번 봐야 하는 문구와 이모티콘.
- **되돌릴 수 없는 빨강** (`danger`): 삭제, 탈퇴, 오류.

### Neutral
- **바탕** (`canvas`), **받침** (`mat`): 화면 바탕과 이모티콘 뒤의 회색 판.
- **보조 글자** (`sub`): 설명, 날짜, 개수.
- **선** (`line`): 보조 버튼과 입력칸의 테두리, 구역 사이 선.
- **눌림과 홈** (`hover`, `track`, `thumb`): 마우스를 올린 상태와 전환 단추의 홈, 손잡이.

### Named Rules

**The 검정은 행동, 초록은 상태 Rule.** 검정은 "누르세요", 초록은 "지금 이것" 또는 "됐어요"다. 초록 버튼, 초록 링크, 초록 장식 아이콘은 없다. 로고만 예외다.

**The 초록은 혼자 말하지 않는다 Rule.** 켜진 초록은 흰 바탕과의 대비가 2.28:1이라 색만으로는 잘 안 보이는 사람이 있다. 선택에는 체크나 글자 굵기를, 완료에는 문구를 함께 쓴다.

**The 밝은 받침 Rule.** 다크에서도 이모티콘 뒤는 `mat-dark`로 밝게 둔다. 투명 배경에 검은 선으로 그린 그림이 사라지지 않게 한다. 받침 위 글자는 다크에서도 검정 계열을 쓴다.

## Typography

**Display / Body Font:** Pretendard Variable (없으면 system-ui, sans-serif)

글꼴은 하나다. 크기와 굵기로만 단계를 만든다. 에디터 캔버스에서 작가가 고르는 글꼴은 이 규칙과 별개다.

### Hierarchy
- **Hero** (`hero`, 휴대폰 `hero-mobile`): 랜딩 첫 제목에만.
- **Section** (`section`, 휴대폰 `section-mobile`): 랜딩의 구역 제목. 마지막 제목만 48px, 휴대폰 34px.
- **Page** (`page`, 휴대폰 `page-mobile`): 대시보드, 설정 같은 작업 화면의 제목. 로그인 제목은 26px, 휴대폰 23px.
- **Title** (`title`): 구역 안의 작은 제목.
- **Body** (`body`): 본문과 입력칸. 한 줄은 640px를 넘기지 않는다.
- **Control** (`control`): 버튼, 탭, 메뉴.
- **Meta** (`meta`): 설명, 상태, 날짜.
- **Fine** (`fine`): 약관과 바닥글. 이보다 작은 글자는 12px 배지뿐이다.

### Named Rules

**The 낱말을 자르지 않는다 Rule.** 한국어는 `word-break: keep-all`, 제목은 `text-wrap: balance`를 쓴다. 긴 이메일과 주소가 들어가는 칸만 `overflow-wrap: anywhere`로 푼다.

**The 입력칸은 16px Rule.** 더 작으면 아이폰에서 누를 때 화면이 확대된다.

## Layout

내용 폭은 최대 1320px이고 가운데 둔다. 좌우 여백은 PC 40px, 태블릿 28px, 휴대폰 16px이다. 헤더는 72px, 휴대폰 60px이다.

간격은 4px 단위로 고른다. 한 묶음 안은 8~16px, 묶음 사이는 그 두 배 이상이다. 랜딩 구역 사이는 120px에서 휴대폰 72px까지 줄인다.

| 화면 폭 | 바뀌는 것 |
|---|---|
| 1180px 이하 | 프로젝트 4칸이 3칸으로, 에디터 이미지 목록이 한 줄로 |
| 900px 이하 | 옆 목록이 위쪽 가로 목록으로, 에디터 패널이 캔버스 아래로, 로그인 그림이 위로 |
| 680px 이하 | 프로젝트 2칸, 헤더 메뉴는 햄버거, 에디터 완료 버튼은 아래 고정 |
| 360px 이하 | 제목과 간격을 한 단계 더 줄임 |

- 너비는 화면이 아니라 부품이 놓인 자리로 판단한다(`@container`).
- 모든 화면을 320, 390, 820, 1180, 1440px에서 확인한다.
- 가로로 넘기는 목록은 다음 항목이 살짝 보이거나 끝이 흐려져야 한다.
- 글자 상자는 높이를 고정하지 않는다. 번역하면 길이가 달라진다.
- 로그인 전 헤더는 가운데 메뉴와 로그인 버튼을 두고, 로그인하면 어느 화면이든 로고, 알림, 프로필만 둔다. 680px 이하 로그인 전 화면은 햄버거 메뉴다. 언어 선택은 프로필 메뉴, 햄버거 메뉴, 바닥글에 있다.

## Elevation & Depth

기본은 평평하다. 구역은 여백과 받침 색으로 나누고, 그림자는 화면 위에 실제로 떠 있는 것에만 쓴다.

**Shadow Vocabulary**
- **떠 있는 창** (`0 16px 48px rgb(0 0 0 / .14)`, 다크 `.5`): 알림, 메뉴
- **전환 손잡이** (`0 1px 3px rgb(0 0 0 / .12)`): 전환 단추에서 고른 칸
- **앱 창** (`0 28px 70px rgb(0 0 0 / .14)`): 랜딩 첫 화면의 앱 창 하나

대화 상자는 그림자 대신 뒤를 어둡게 한다(`rgb(0 0 0 / .45)`). 다크에서는 `raised-dark`로 바탕보다 조금 밝게 띄운다.

**The 유리는 한 장 Rule.** 반투명과 흐림은 랜딩의 앱 창과 휴대폰 하단 버튼 바에만 쓴다. 헤더, 카드, 메뉴에는 쓰지 않는다.

## Shapes

모서리는 크기를 따라간다. 안쪽이 바깥보다 둥글면 안 된다.

| 이름 | 쓰는 곳 |
|---|---|
| `inner` | 전환 단추 안쪽 칸 |
| `small` | 작은 버튼, 아이콘 버튼, 칩, 옆 목록 |
| `control` | 버튼, 입력칸, 번역 후보 |
| `thumb` | 목록의 이모티콘 받침 |
| `panel` | 알림, 메뉴, 대화 상자, 작가 의견 |
| `stage` | 로그인 그림처럼 큰 무대 |
| `full` | 프로필, 배지, 진행 막대 |

- 테두리는 1px `line`, 선택은 2px `state`다.
- 아이콘은 Lucide 하나로 맞춘다. 크기 20px, 선 굵기 1.8px, 작은 상태 표시는 16px에 2.6px.
- 랜딩의 정사각형 영상은 원본 모서리를 따라 한 변의 9%로 둥글린다.

## Components

### Buttons
담백하고 또렷하다. 한 화면에 검정 버튼은 하나다.
- **Primary:** `button-primary`. 마우스를 올리면 투명도 .86. 에디터의 "완료하고 다음"은 52px, 대시보드의 만들기 버튼은 56px.
- **Secondary:** `button-secondary`, 1px `line` 테두리.
- **글자 링크:** 셋째로 중요한 일. 밑줄로 누를 수 있음을 알린다.
- **Danger:** 확인 창의 마지막 버튼에만. 목록에서는 빨간 글자만 쓴다.
- **Focus:** 3px `ink` 외곽선, 2px 띄움. 모든 부품이 같다.
- **Disabled:** 왜 못 누르는지 가까이에 글로 알린다.
- **누르는 크기:** 44px 이상. 전환 단추 안쪽 칸(38px)은 바깥 틀까지 44px로 본다.

### Inputs
`input`. 1px `line` 테두리가 입력 중에는 `ink`로 진해진다. 이름표는 칸 위에 늘 보인다. 오류는 칸 아래에 무엇을 고칠지 쓴다.

### Options
번역 후보를 고르는 카드. 문구, 말투 설명, 확인할 점 순서로 쌓는다. 고르면 2px `state` 테두리와 오른쪽 체크가 함께 나온다. 위험한 표현은 이유와 대안을 바로 보여 준다.

### Chips and Segments
- **칩:** 찾은 문구, 종류 고르기. 고르면 2px `state` 테두리와 진한 글자.
- **전환 단추:** 원본·자동·편집, 언어처럼 둘에서 넷 중 하나를 바로 바꿀 때.
- **탭:** 번역·폰트·스타일. 고른 탭은 검정 밑줄과 진한 글자.

### Project Thumbnails
카드 상자를 만들지 않는다. 회색 받침 위에 그림, 그 아래 제목, 상태, 종류와 날짜를 쓴다. 전체를 눌러 연다. 개수는 "이미지 24개", 진행은 "생성 중, 6/24"로 쓴다.

### Navigation
- **작업 화면:** 왼쪽 220px 목록. 고른 항목은 `track` 바탕과 진한 글자.
- **알림:** 종 아이콘을 누르면 떠 있는 창이 열린다. 새 소식은 초록 점과 "읽지 않은 소식" 문구로 알린다.

### Dialogs
최대 420px. 제목, 한두 문장, 버튼 둘. Esc와 바깥 클릭으로 닫히고 원래 버튼으로 초점이 돌아간다. 되돌릴 수 없는 일에만 확인을 받는다.

### States
- **처리 중:** 진행 막대와 함께 지금 하는 일을 쓴다.
- **빈 화면:** 비어 있다고만 하지 않고 다음에 할 일을 버튼으로 준다.
- **오류와 점검:** 무슨 일인지, 작업이 안전한지, 이제 무엇을 할 수 있는지 순서로 쓴다. 햄스터는 말풍선으로 상황만 짧게 거든다.

### Signature
- **앱 창 데모 (랜딩):** 생성, 문구 추천, 현지화, 검토를 한 창에서 이어 보여 준다. 멈춤 버튼이 있다.
- **하단 버튼 바 (랜딩, 768px 미만):** 첫 화면의 검정 버튼이 위로 사라지면 나타나고, 마지막 구간의 같은 버튼이 보이면 물러난다. 바탕은 `canvas`에서 투명으로 옅어지고 위쪽 흐림도 함께 사라진다. 버튼 밖은 눌리지 않고 뒤 내용이 그대로 눌린다.
- **쌓이는 작업 과정 (랜딩):** 다음 그림이 앞 그림 위로 올라온다. 스크롤을 가로채지 않는다. 화면이 낮으면 쌓지 않고 이어서 보여 준다.
- **타일 햄스터 (로그인):** 인사말이 네 언어로 바뀐다. 멈춤 버튼이 있다.

### Motion
- 반응은 .15초, 선택 표시는 .25초, 자리 이동은 .45초. 움직임은 `cubic-bezier(.2, .8, .2, 1)`.
- 화면을 바꿀 때는 이전 것이 사라진 다음 새것이 나온다. 두 그림을 겹쳐 흐리지 않는다.
- 스크롤할 때마다 구역이 떠오르는 효과는 쓰지 않는다.
- 5초 넘게 저절로 움직이는 것에는 멈춤 버튼을 둔다.
- 동작 줄이기를 켜면 움직이지 않고 완성된 모습을 보여 준다.

### Email
메일 앱이 웹 글꼴, 흐림, 그림자를 지원하지 않는 경우가 많아 표와 인라인 스타일만 쓴다. 색, 검정 버튼, 말투는 같다. 용건, 버튼, 자세한 내용 순서로 쓴다.

## Do's and Don'ts

### Do:
- **Do** 이모티콘을 화면에서 가장 화려한 것으로 둔다.
- **Do** 한 화면에 검정 버튼을 하나만 둔다.
- **Do** 선택과 완료를 초록과 함께 체크, 굵기, 문구로 알린다.
- **Do** 휴대폰에서 먼저 확인하고, 4개 언어로 길이를 본다.
- **Do** 화면 전용 클래스에는 앞글자를 붙인다(`fl-`처럼). 짧은 이름이 겹쳐 다른 화면이 무너진 적이 있다.
- **Do** 새 색이나 새 버튼이 필요하면 이 문서부터 고친다.

### Don't:
- **Don't** 초록을 버튼, 링크, 배경, 장식에 쓴다.
- **Don't** 카드 안에 카드를 넣는다. 랜딩의 앱 창만 예외다.
- **Don't** 그라데이션을 새로 만든다. 랜딩 첫 화면, 기존 영상과 짝을 맞춘 "AI 문구 추천" 그림, 랜딩 휴대폰 하단 버튼 바의 바탕만 예외다.
- **Don't** 반짝이 아이콘, 이모지 아이콘, 제목 위 작은 영문 라벨, 제목 속 한 낱말만 색 바꾸기를 쓴다.
- **Don't** "마법처럼" 같은 과장과 OCR 같은 기술 용어를 화면에 쓴다.
- **Don't** 재지 않은 수치나 받지 않은 승인을 그림이나 문구로 보여 준다.

## Open Decisions

위 규칙은 아래 추천안을 기준으로 썼다. 답이 달라지면 해당 부분을 고친다.

| 정할 것 | 이 문서의 기준 | 상태 |
|---|---|---|
| 주요 버튼 색 | 검정 | 추천, 확인 필요 |
| 로그인 왼쪽 그림 | 밤 배경 타일 햄스터 | 추천, 확인 필요 |
| 대시보드 | Jitter 방식(왼쪽 목록, 만들기 버튼 네 개) | 추천, 확인 필요 |
| 랜딩 첫 화면 | 가운데 제목 아래 앱 창 하나, 그레인 배경 | 추천, 확인 필요 |
| 앱 창 모양을 실제 대시보드와 생성 화면에도 쓸지 | 쓰지 않음. 대신 데모의 첫 장면을 실제 화면에 맞춘다 | 확인 필요 |
| 랜딩 말투 | 지금처럼 합니다체 | 확인 필요 |

사용자가 이미 정한 것: 초록 로고 유지, 보조 버튼은 흰 배경과 옅은 테두리, 새 다크 스타일, 공통 헤더에서 언어 선택 제거, 작업 헤더의 알림 창, 랜딩의 앱 창 데모와 쌓이는 작업 과정, "작업 결과" 제거.

**시안에서 아직 다른 것 (구현할 때 이 문서에 맞춘다)**
- 모서리 10, 18, 22, 26, 30px는 가까운 단계로 합친다.
- 굵기 500, 600, 750은 550, 650, 700으로 합친다. 랜딩 첫 제목의 600은 그대로 둔다.
- 삭제 버튼의 빨강 `#c02a1b`는 `danger`로 합친다.
- 랜딩 작업 과정 영상에는 아직 멈춤 버튼이 없다. 반복 재생이라 필요하다.
- 다크용 로고 파일이 없어 지금은 밝기를 올려 쓴다.
- 네이버 로그인 버튼 규정은 공식 페이지를 읽지 못해 확인하지 못했다. 지금 색(흰 버튼, 초록 N)을 그대로 쓴다.

**로그인 버튼 규정 (2026-12-31 확인)**
- 카카오([디자인 가이드](https://developers.kakao.com/docs/ko/kakaologin/design-guide)): 바탕 `#FEE500`, 말풍선 `#000000`, 글자는 검정 85%, 모서리 12px, 문구 "카카오 로그인". 흰 바탕은 쓸 수 없어서 시안과 달리 노란색이다. 가입 화면에서도 같은 문구를 쓴다.
- 구글([브랜드 가이드](https://developers.google.com/identity/branding-guidelines)): 표준 색 G, 다른 로그인 버튼과 같은 크기.
- 네 버튼의 크기와 모서리(12px)를 똑같이 맞춘다.
