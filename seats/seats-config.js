// 由 sync-config.mjs 產生，供直接開啟 index.html 時使用。
window.MileSpaceSeatConfig = {
  "version": 4,
  "venue": "rizy",
  "provisional": false,
  "totalSeats": 41,
  "note": "使用者確認的 rizy 雙翼空間 41 席平面圖：主區 24 席、視線受限 17 席。",
  "canvas": {
    "aspectRatio": 1.25,
    "minWidth": 0,
    "mobileWidth": 1300,
    "zoomWidth": 1800,
    "seatWidth": 3.6,
    "seatHeight": 3.25,
    "backgroundImage": "assets/venue/floorplan-41.svg",
    "backgroundMode": "floorplan"
  },
  "stage": {
    "label": "舞台 STAGE（MILE SPACE）",
    "x": 69.7,
    "y": 8.875,
    "width": 53.4,
    "height": 9.25
  },
  "zones": [
    {
      "id": "bar",
      "name": "① 吧台區（7 席）",
      "view": "limited",
      "photos": [
        {
          "src": "assets/venue/bar.webp",
          "alt": "黑色大理石吧台與一排高腳椅",
          "caption": "黑色大理石吧台與一排高腳椅"
        }
      ],
      "photoButton": {
        "x": 23.5,
        "y": 29.375,
        "width": 8.8,
        "height": 3.75
      },
      "shortName": "吧台區",
      "description": "視線受限・單人專屬"
    },
    {
      "id": "corner",
      "name": "② 黃色沙發角落區（10 席）",
      "view": "limited",
      "photos": [
        {
          "src": "assets/venue/corner-mirrors.webp",
          "alt": "拱形鏡牆旁的白色大理石桌與黃色單人沙發",
          "caption": "拱形鏡牆旁的白色大理石桌與黃色單人沙發"
        },
        {
          "src": "assets/venue/corner-railing.webp",
          "alt": "木製繩索樓梯旁的白色大理石桌與黃色單人沙發",
          "caption": "木製繩索樓梯旁的白色大理石桌與黃色單人沙發"
        }
      ],
      "photoButton": {
        "x": 15.2,
        "y": 86.625,
        "width": 8.8,
        "height": 3.75
      },
      "shortName": "黃色沙發角落區",
      "description": "視線受限・靠鏡牆 3 桌＋樓梯側 1 桌＋樓梯前 1 桌"
    },
    {
      "id": "stage_left",
      "name": "③ 舞台前左側圓桌（6 席）",
      "view": "full",
      "photos": [
        {
          "src": "assets/venue/main.webp",
          "alt": "舞台左側、靠近陽台玻璃門的圓形木桌",
          "caption": "舞台左側、靠近陽台玻璃門的圓形木桌"
        }
      ],
      "photoButton": {
        "x": 65,
        "y": 28.75,
        "width": 8.8,
        "height": 3.75
      },
      "shortName": "舞台前左側圓桌",
      "description": "視線完整・2 張三人圓桌"
    },
    {
      "id": "banquette",
      "name": "④ 舞台前靠牆長沙發（12 席）",
      "view": "full",
      "photos": [
        {
          "src": "assets/venue/main.webp",
          "alt": "舞台右側的長沙發與圓形木桌",
          "caption": "舞台右側的長沙發與圓形木桌"
        }
      ],
      "photoButton": {
        "x": 66,
        "y": 43.75,
        "width": 8.8,
        "height": 3.75
      },
      "shortName": "舞台前靠牆長沙發",
      "description": "視線完整・4 張圓桌（每桌長沙發 2 席＋走道藍椅 1 席）"
    },
    {
      "id": "rear",
      "name": "⑤ 後方座位區（6 席）",
      "view": "full",
      "photos": [
        {
          "src": "assets/venue/rear.webp",
          "alt": "後方的方桌、綠色長椅、布幕與樓梯",
          "caption": "後方的方桌、綠色長椅、布幕與樓梯"
        }
      ],
      "photoButton": {
        "x": 78.2,
        "y": 86.25,
        "width": 8.8,
        "height": 3.75
      },
      "shortName": "後方座位區",
      "description": "面向舞台・視線完整（2 張雙人方桌＋綠長椅）"
    }
  ],
  "features": [],
  "tables": [
    {
      "id": "T1",
      "label": "黑色大理石吧台",
      "zone": "bar",
      "shape": "bar",
      "type": "bar-7",
      "rotation": 0,
      "x": 8.1,
      "y": 32.5,
      "width": 6.6,
      "height": 28
    },
    {
      "id": "T2",
      "label": "鏡牆 1 號大理石桌",
      "zone": "corner",
      "shape": "round",
      "type": "marble-2",
      "rotation": 0,
      "x": 15.2,
      "y": 62.5,
      "width": 3.8,
      "height": 4.75
    },
    {
      "id": "T3",
      "label": "鏡牆 2 號大理石桌",
      "zone": "corner",
      "shape": "round",
      "type": "marble-2",
      "rotation": 0,
      "x": 15.2,
      "y": 72,
      "width": 3.8,
      "height": 4.75
    },
    {
      "id": "T4",
      "label": "鏡牆 3 號大理石桌",
      "zone": "corner",
      "shape": "round",
      "type": "marble-2",
      "rotation": 0,
      "x": 15.2,
      "y": 81.5,
      "width": 3.8,
      "height": 4.75
    },
    {
      "id": "T5",
      "label": "樓梯井前方圓桌（黃沙發）",
      "zone": "corner",
      "shape": "round",
      "type": "marble-2",
      "rotation": 0,
      "x": 44.5,
      "y": 56.75,
      "width": 4,
      "height": 5
    },
    {
      "id": "T6",
      "label": "靠樓梯西側（雙人）",
      "zone": "corner",
      "shape": "round",
      "type": "marble-2",
      "rotation": 0,
      "x": 26.8,
      "y": 72.5,
      "width": 3.8,
      "height": 4.75
    },
    {
      "id": "T7",
      "label": "舞台前左側 1 號圓桌",
      "zone": "stage_left",
      "shape": "round",
      "type": "round-3",
      "rotation": 0,
      "x": 53,
      "y": 28.5,
      "width": 4.4,
      "height": 5.5
    },
    {
      "id": "T8",
      "label": "舞台前左側 2 號圓桌",
      "zone": "stage_left",
      "shape": "round",
      "type": "round-3",
      "rotation": 0,
      "x": 53,
      "y": 40.75,
      "width": 4.4,
      "height": 5.5
    },
    {
      "id": "T9",
      "label": "長沙發 1 號圓桌",
      "zone": "banquette",
      "shape": "round",
      "type": "banquette-3",
      "rotation": 0,
      "x": 80.8,
      "y": 27,
      "width": 4,
      "height": 5
    },
    {
      "id": "T10",
      "label": "長沙發 2 號圓桌",
      "zone": "banquette",
      "shape": "round",
      "type": "banquette-3",
      "rotation": 0,
      "x": 80.8,
      "y": 37,
      "width": 4,
      "height": 5
    },
    {
      "id": "T11",
      "label": "長沙發 3 號圓桌",
      "zone": "banquette",
      "shape": "round",
      "type": "banquette-3",
      "rotation": 0,
      "x": 80.8,
      "y": 47,
      "width": 4,
      "height": 5
    },
    {
      "id": "T12",
      "label": "長沙發 4 號圓桌",
      "zone": "banquette",
      "shape": "round",
      "type": "banquette-3",
      "rotation": 0,
      "x": 80.8,
      "y": 57,
      "width": 4,
      "height": 5
    },
    {
      "id": "T13",
      "label": "黃燈桌",
      "zone": "rear",
      "shape": "square",
      "type": "square-2",
      "rotation": 0,
      "x": 71,
      "y": 80,
      "width": 4.4,
      "height": 5.5
    },
    {
      "id": "T14",
      "label": "方桌",
      "zone": "rear",
      "shape": "square",
      "type": "square-2",
      "rotation": 0,
      "x": 85.4,
      "y": 78,
      "width": 4.4,
      "height": 5.5
    },
    {
      "id": "T15",
      "label": "綠長椅",
      "zone": "rear",
      "shape": "bench",
      "type": "bench-2",
      "rotation": 0,
      "x": 61.1,
      "y": 78,
      "width": 5,
      "height": 10.5
    }
  ],
  "seats": [
    {
      "id": "BAR1",
      "label": "BAR1",
      "zone": "bar",
      "table": "T1",
      "type": "bar-stool",
      "x": 14.2,
      "y": 20.5,
      "width": 4.8,
      "height": 3.375
    },
    {
      "id": "BAR2",
      "label": "BAR2",
      "zone": "bar",
      "table": "T1",
      "type": "bar-stool",
      "x": 14.2,
      "y": 24.375,
      "width": 4.8,
      "height": 3.375
    },
    {
      "id": "BAR3",
      "label": "BAR3",
      "zone": "bar",
      "table": "T1",
      "type": "bar-stool",
      "x": 14.2,
      "y": 28.25,
      "width": 4.8,
      "height": 3.375
    },
    {
      "id": "BAR4",
      "label": "BAR4",
      "zone": "bar",
      "table": "T1",
      "type": "bar-stool",
      "x": 14.2,
      "y": 32.125,
      "width": 4.8,
      "height": 3.375
    },
    {
      "id": "BAR5",
      "label": "BAR5",
      "zone": "bar",
      "table": "T1",
      "type": "bar-stool",
      "x": 14.2,
      "y": 36,
      "width": 4.8,
      "height": 3.375
    },
    {
      "id": "BAR6",
      "label": "BAR6",
      "zone": "bar",
      "table": "T1",
      "type": "bar-stool",
      "x": 14.2,
      "y": 39.875,
      "width": 4.8,
      "height": 3.375
    },
    {
      "id": "BAR7",
      "label": "BAR7",
      "zone": "bar",
      "table": "T1",
      "type": "bar-stool",
      "x": 14.2,
      "y": 43.75,
      "width": 4.8,
      "height": 3.375
    },
    {
      "id": "C1",
      "label": "C1",
      "zone": "corner",
      "table": "T2",
      "type": "mustard-armchair",
      "x": 11.3,
      "y": 62.5,
      "width": 3.6,
      "height": 3.5
    },
    {
      "id": "C2",
      "label": "C2",
      "zone": "corner",
      "table": "T2",
      "type": "mustard-armchair",
      "x": 19.1,
      "y": 62.5,
      "width": 3.6,
      "height": 3.5
    },
    {
      "id": "C3",
      "label": "C3",
      "zone": "corner",
      "table": "T3",
      "type": "mustard-armchair",
      "x": 11.3,
      "y": 72,
      "width": 3.6,
      "height": 3.5
    },
    {
      "id": "C4",
      "label": "C4",
      "zone": "corner",
      "table": "T3",
      "type": "mustard-armchair",
      "x": 19.1,
      "y": 72,
      "width": 3.6,
      "height": 3.5
    },
    {
      "id": "C5",
      "label": "C5",
      "zone": "corner",
      "table": "T4",
      "type": "mustard-armchair",
      "x": 11.3,
      "y": 81.5,
      "width": 3.6,
      "height": 3.5
    },
    {
      "id": "C6",
      "label": "C6",
      "zone": "corner",
      "table": "T4",
      "type": "mustard-armchair",
      "x": 19.1,
      "y": 81.5,
      "width": 3.6,
      "height": 3.5
    },
    {
      "id": "C7",
      "label": "C7",
      "zone": "corner",
      "table": "T5",
      "type": "mustard-armchair",
      "x": 40.3,
      "y": 56.75,
      "width": 3.6,
      "height": 3.5
    },
    {
      "id": "C8",
      "label": "C8",
      "zone": "corner",
      "table": "T5",
      "type": "mustard-armchair",
      "x": 48.7,
      "y": 56.75,
      "width": 3.6,
      "height": 3.5
    },
    {
      "id": "C9",
      "label": "C9",
      "zone": "corner",
      "table": "T6",
      "type": "mustard-armchair",
      "x": 26.8,
      "y": 67.812,
      "width": 3.6,
      "height": 3.5
    },
    {
      "id": "C10",
      "label": "C10",
      "zone": "corner",
      "table": "T6",
      "type": "mustard-armchair",
      "x": 26.8,
      "y": 77.312,
      "width": 3.6,
      "height": 3.5
    },
    {
      "id": "W1",
      "label": "W1",
      "zone": "stage_left",
      "table": "T7",
      "type": "teal-chair",
      "x": 53,
      "y": 23.625,
      "width": 3.6,
      "height": 3.25
    },
    {
      "id": "W2",
      "label": "W2",
      "zone": "stage_left",
      "table": "T7",
      "type": "teal-chair",
      "x": 48.5,
      "y": 30.375,
      "width": 3.6,
      "height": 3.25
    },
    {
      "id": "W3",
      "label": "W3",
      "zone": "stage_left",
      "table": "T7",
      "type": "teal-chair",
      "x": 57.5,
      "y": 30.375,
      "width": 3.6,
      "height": 3.25
    },
    {
      "id": "W4",
      "label": "W4",
      "zone": "stage_left",
      "table": "T8",
      "type": "teal-chair",
      "x": 53,
      "y": 35.875,
      "width": 3.6,
      "height": 3.25
    },
    {
      "id": "W5",
      "label": "W5",
      "zone": "stage_left",
      "table": "T8",
      "type": "teal-chair",
      "x": 48.5,
      "y": 42.875,
      "width": 3.6,
      "height": 3.25
    },
    {
      "id": "W6",
      "label": "W6",
      "zone": "stage_left",
      "table": "T8",
      "type": "teal-chair",
      "x": 57.5,
      "y": 42.875,
      "width": 3.6,
      "height": 3.25
    },
    {
      "id": "S1",
      "label": "S1",
      "zone": "banquette",
      "table": "T9",
      "type": "banquette",
      "x": 86.1,
      "y": 25.188,
      "width": 3.8,
      "height": 2.875
    },
    {
      "id": "S2",
      "label": "S2",
      "zone": "banquette",
      "table": "T9",
      "type": "banquette",
      "x": 86.1,
      "y": 28.438,
      "width": 3.8,
      "height": 2.875
    },
    {
      "id": "S3",
      "label": "S3",
      "zone": "banquette",
      "table": "T9",
      "type": "teal-chair",
      "x": 76.3,
      "y": 27,
      "width": 3.8,
      "height": 2.875
    },
    {
      "id": "S4",
      "label": "S4",
      "zone": "banquette",
      "table": "T10",
      "type": "banquette",
      "x": 86.1,
      "y": 35.188,
      "width": 3.8,
      "height": 2.875
    },
    {
      "id": "S5",
      "label": "S5",
      "zone": "banquette",
      "table": "T10",
      "type": "banquette",
      "x": 86.1,
      "y": 38.438,
      "width": 3.8,
      "height": 2.875
    },
    {
      "id": "S6",
      "label": "S6",
      "zone": "banquette",
      "table": "T10",
      "type": "teal-chair",
      "x": 76.3,
      "y": 37,
      "width": 3.8,
      "height": 2.875
    },
    {
      "id": "S7",
      "label": "S7",
      "zone": "banquette",
      "table": "T11",
      "type": "banquette",
      "x": 86.1,
      "y": 45.188,
      "width": 3.8,
      "height": 2.875
    },
    {
      "id": "S8",
      "label": "S8",
      "zone": "banquette",
      "table": "T11",
      "type": "banquette",
      "x": 86.1,
      "y": 48.438,
      "width": 3.8,
      "height": 2.875
    },
    {
      "id": "S9",
      "label": "S9",
      "zone": "banquette",
      "table": "T11",
      "type": "teal-chair",
      "x": 76.3,
      "y": 47,
      "width": 3.8,
      "height": 2.875
    },
    {
      "id": "S10",
      "label": "S10",
      "zone": "banquette",
      "table": "T12",
      "type": "banquette",
      "x": 86.1,
      "y": 55.188,
      "width": 3.8,
      "height": 2.875
    },
    {
      "id": "S11",
      "label": "S11",
      "zone": "banquette",
      "table": "T12",
      "type": "banquette",
      "x": 86.1,
      "y": 58.438,
      "width": 3.8,
      "height": 2.875
    },
    {
      "id": "S12",
      "label": "S12",
      "zone": "banquette",
      "table": "T12",
      "type": "teal-chair",
      "x": 76.2,
      "y": 57,
      "width": 3.8,
      "height": 2.875
    },
    {
      "id": "B1",
      "label": "B1",
      "zone": "rear",
      "table": "T13",
      "type": "chair",
      "x": 71,
      "y": 74.875,
      "width": 3.8,
      "height": 3.5
    },
    {
      "id": "B2",
      "label": "B2",
      "zone": "rear",
      "table": "T13",
      "type": "chair",
      "x": 71,
      "y": 85.125,
      "width": 3.8,
      "height": 3.5
    },
    {
      "id": "B3",
      "label": "B3",
      "zone": "rear",
      "table": "T14",
      "type": "chair",
      "x": 85.4,
      "y": 72.875,
      "width": 3.8,
      "height": 3.5
    },
    {
      "id": "B4",
      "label": "B4",
      "zone": "rear",
      "table": "T14",
      "type": "chair",
      "x": 85.4,
      "y": 83.125,
      "width": 3.8,
      "height": 3.5
    },
    {
      "id": "B5",
      "label": "B5",
      "zone": "rear",
      "table": "T15",
      "type": "green-bench",
      "x": 61.1,
      "y": 75.375,
      "width": 3.6,
      "height": 3.5
    },
    {
      "id": "B6",
      "label": "B6",
      "zone": "rear",
      "table": "T15",
      "type": "green-bench",
      "x": 61.1,
      "y": 80.375,
      "width": 3.6,
      "height": 3.5
    }
  ],
  "areaLegend": [
    {
      "color": "#2A7B88",
      "text": "主區面向舞台（W1–W6 共 6 席、S1–S12 共 12 席）"
    },
    {
      "color": "#46966A",
      "text": "後方座位面向舞台（B1–B6 共 6 席）"
    },
    {
      "color": "#C9A232",
      "text": "黃色沙發角落・視線受限（C1–C10 共 10 席）"
    },
    {
      "color": "#6E5239",
      "text": "吧台・視線受限單人專屬（BAR1–BAR7 共 7 席）"
    }
  ]
};
