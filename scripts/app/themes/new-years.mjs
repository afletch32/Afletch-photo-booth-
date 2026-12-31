// Reusable NYE theme; original art, exact photo openings and short sound cues.
export function createNewYearsTheme() {
  return {
    "name": "New Year's Eve",
    "useSharedGuestScreens": true,
    "eventTypes": [
      "holiday",
      "party",
      "community",
      "general"
    ],
    "fontPairingStyle": "elegant",
    "accent": "#d4b779",
    "accent2": "#f6f3ec",
    "fontHeading": "'Playfair Display', Georgia, serif",
    "fontBody": "'Avenir Next', Avenir, sans-serif",
    "font": "Georgia, serif",
    "logo": "",
    "backgrounds": [
      "/assets/themes/new-years/gold-landscape-background.webp",
      "/assets/themes/new-years/gold-portrait-background.webp",
      "/assets/themes/new-years/silver-landscape-background.webp",
      "/assets/themes/new-years/silver-portrait-background.webp"
    ],
    "welcome": {
      "title": "Happy New Year!",
      "portrait": "",
      "landscape": "",
      "prompt": "Tap to Start"
    },
    "overlays": [
      {
        "src": "/assets/themes/new-years/overlays/gold-portrait.png",
        "name": "Midnight Gold Portrait",
        "orientation": "portrait",
        "type": "photo",
        "aspectRatio": "2:3",
        "photoSlots": [
          {
            "x": 0.07333333333333333,
            "y": 0.06666666666666667,
            "width": 0.8533333333333334,
            "height": 0.7888888888888889,
            "objectFit": "cover",
            "borderRadius": 0
          }
        ],
        "textFields": [
          {
            "key": "event_name",
            "xPct": 0.17,
            "yPct": 0.885,
            "wPct": 0.66,
            "hPct": 0.075,
            "fontFamily": "Georgia, serif",
            "fontWeight": "700",
            "fontSize": 58,
            "minFontSize": 18,
            "color": "#f9dc91",
            "align": "center"
          }
        ]
      },
      {
        "src": "/assets/themes/new-years/overlays/gold-landscape.png",
        "name": "Midnight Gold Landscape",
        "orientation": "landscape",
        "type": "photo",
        "aspectRatio": "3:2",
        "photoSlots": [
          {
            "x": 0.07,
            "y": 0.16,
            "width": 0.86,
            "height": 0.71,
            "objectFit": "cover",
            "borderRadius": 0
          }
        ],
        "textFields": [
          {
            "key": "event_name",
            "xPct": 0.18,
            "yPct": 0.885,
            "wPct": 0.64,
            "hPct": 0.085,
            "fontFamily": "Georgia, serif",
            "fontWeight": "700",
            "fontSize": 52,
            "minFontSize": 18,
            "color": "#f9dc91",
            "align": "center"
          }
        ]
      },
      {
        "src": "/assets/themes/new-years/overlays/silver-portrait.png",
        "name": "Midnight Disco Portrait",
        "orientation": "portrait",
        "type": "photo",
        "aspectRatio": "2:3",
        "photoSlots": [
          {
            "x": 0.07333333333333333,
            "y": 0.10222222222222223,
            "width": 0.8533333333333334,
            "height": 0.77,
            "objectFit": "cover",
            "borderRadius": 0
          }
        ],
        "textFields": [
          {
            "key": "event_name",
            "xPct": 0.17,
            "yPct": 0.885,
            "wPct": 0.66,
            "hPct": 0.075,
            "fontFamily": "Georgia, serif",
            "fontWeight": "700",
            "fontSize": 58,
            "minFontSize": 18,
            "color": "#f6f5fb",
            "align": "center"
          }
        ]
      },
      {
        "src": "/assets/themes/new-years/overlays/silver-landscape.png",
        "name": "Midnight Disco Landscape",
        "orientation": "landscape",
        "type": "photo",
        "aspectRatio": "3:2",
        "photoSlots": [
          {
            "x": 0.07555555555555556,
            "y": 0.12333333333333334,
            "width": 0.8477777777777777,
            "height": 0.735,
            "objectFit": "cover",
            "borderRadius": 0
          }
        ],
        "textFields": [
          {
            "key": "event_name",
            "xPct": 0.18,
            "yPct": 0.885,
            "wPct": 0.64,
            "hPct": 0.085,
            "fontFamily": "Georgia, serif",
            "fontWeight": "700",
            "fontSize": 52,
            "minFontSize": 18,
            "color": "#f6f5fb",
            "align": "center"
          }
        ]
      }
    ],
    "templates": [
      {
        "src": "/assets/themes/new-years/templates/gold-double-strip.png",
        "name": "Midnight Gold Double Strip",
        "layout": "double_column",
        "orientation": "portrait",
        "photoSlots": [
          {
            "x": 0.041666666666666664,
            "y": 0.19833333333333333,
            "width": 0.4166666666666667,
            "height": 0.23,
            "objectFit": "cover",
            "borderRadius": 0,
            "sourceIndex": 0
          },
          {
            "x": 0.041666666666666664,
            "y": 0.4572222222222222,
            "width": 0.4166666666666667,
            "height": 0.23,
            "objectFit": "cover",
            "borderRadius": 0,
            "sourceIndex": 1
          },
          {
            "x": 0.041666666666666664,
            "y": 0.7155555555555555,
            "width": 0.4166666666666667,
            "height": 0.22944444444444445,
            "objectFit": "cover",
            "borderRadius": 0,
            "sourceIndex": 2
          },
          {
            "x": 0.5416666666666666,
            "y": 0.19833333333333333,
            "width": 0.4166666666666667,
            "height": 0.23,
            "objectFit": "cover",
            "borderRadius": 0,
            "sourceIndex": 0
          },
          {
            "x": 0.5416666666666666,
            "y": 0.4572222222222222,
            "width": 0.4166666666666667,
            "height": 0.23,
            "objectFit": "cover",
            "borderRadius": 0,
            "sourceIndex": 1
          },
          {
            "x": 0.5416666666666666,
            "y": 0.7155555555555555,
            "width": 0.4166666666666667,
            "height": 0.22944444444444445,
            "objectFit": "cover",
            "borderRadius": 0,
            "sourceIndex": 2
          }
        ],
        "textFields": [
          {
            "key": "event_name",
            "xPct": 0.055,
            "yPct": 0.952,
            "wPct": 0.39,
            "hPct": 0.041,
            "fontFamily": "Georgia, serif",
            "fontWeight": "700",
            "fontSize": 34,
            "minFontSize": 18,
            "color": "#f9dc91",
            "align": "center"
          },
          {
            "key": "event_name",
            "xPct": 0.555,
            "yPct": 0.952,
            "wPct": 0.39,
            "hPct": 0.041,
            "fontFamily": "Georgia, serif",
            "fontWeight": "700",
            "fontSize": 34,
            "minFontSize": 18,
            "color": "#f9dc91",
            "align": "center"
          }
        ]
      },
      {
        "src": "/assets/themes/new-years/templates/silver-double-strip.png",
        "name": "Midnight Disco Double Strip",
        "layout": "double_column",
        "orientation": "portrait",
        "photoSlots": [
          {
            "x": 0.041666666666666664,
            "y": 0.19833333333333333,
            "width": 0.4166666666666667,
            "height": 0.23,
            "objectFit": "cover",
            "borderRadius": 0,
            "sourceIndex": 0
          },
          {
            "x": 0.041666666666666664,
            "y": 0.4572222222222222,
            "width": 0.4166666666666667,
            "height": 0.23,
            "objectFit": "cover",
            "borderRadius": 0,
            "sourceIndex": 1
          },
          {
            "x": 0.041666666666666664,
            "y": 0.7155555555555555,
            "width": 0.4166666666666667,
            "height": 0.22944444444444445,
            "objectFit": "cover",
            "borderRadius": 0,
            "sourceIndex": 2
          },
          {
            "x": 0.5416666666666666,
            "y": 0.19833333333333333,
            "width": 0.4166666666666667,
            "height": 0.23,
            "objectFit": "cover",
            "borderRadius": 0,
            "sourceIndex": 0
          },
          {
            "x": 0.5416666666666666,
            "y": 0.4572222222222222,
            "width": 0.4166666666666667,
            "height": 0.23,
            "objectFit": "cover",
            "borderRadius": 0,
            "sourceIndex": 1
          },
          {
            "x": 0.5416666666666666,
            "y": 0.7155555555555555,
            "width": 0.4166666666666667,
            "height": 0.22944444444444445,
            "objectFit": "cover",
            "borderRadius": 0,
            "sourceIndex": 2
          }
        ],
        "textFields": [
          {
            "key": "event_name",
            "xPct": 0.055,
            "yPct": 0.952,
            "wPct": 0.39,
            "hPct": 0.041,
            "fontFamily": "Georgia, serif",
            "fontWeight": "700",
            "fontSize": 34,
            "minFontSize": 18,
            "color": "#f6f5fb",
            "align": "center"
          },
          {
            "key": "event_name",
            "xPct": 0.555,
            "yPct": 0.952,
            "wPct": 0.39,
            "hPct": 0.041,
            "fontFamily": "Georgia, serif",
            "fontWeight": "700",
            "fontSize": 34,
            "minFontSize": 18,
            "color": "#f6f5fb",
            "align": "center"
          }
        ]
      }
    ],
    "soundEffects": {
      "start": "/assets/themes/new-years/sounds/start-cork-pop.mp3",
      "tap": "/assets/themes/new-years/sounds/button-click.mp3",
      "countdown": "/assets/themes/new-years/sounds/countdown-tick.mp3",
      "photoCaptured": "/assets/themes/new-years/sounds/capture-confetti.mp3",
      "shareReady": "/assets/themes/new-years/sounds/qr-glass-clink.mp3",
      "goodbye": "/assets/themes/new-years/sounds/thank-you-fireworks.mp3"
    },
    "vibeSummary": "Champagne gold fireworks or silver mirrorball sparkle, with customizable event wording and festive sound cues"
  };
}
