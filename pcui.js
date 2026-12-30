// パソコンとレジの買い物画面（カード形式）
export function createShopUI({
  overlay,
  save,
  store,
  refresh,
  wear,
  close,
  miniGame,
  stopGame,
  achieve,
  ITEMS,
  KOKA_ITEMS,
  FOODS
}) {
  const ICONS = {
    collar: '📿',
    bell: '🔔',
    ribbon: '🎀',
    glasses: '👓',
    hat: '👒',
    bandana: '🧣',
    shades: '🕶',
    cape: '🦸',
    crown: '👑',
    mustache: '🥸',
    bowtie: '🎗',
    halo: '😇',
    wings: '🪽',
    kibble: '🥣',
    tuna: '🥫',
    treat: '🍱'
  };

  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };

  const CARD =
    'border:none;border-radius:16px;padding:14px 8px;font-size:14px;white-space:pre-line;background:#fff6e6;color:#3a2a20;';

  function page(title, theme) {
    stopGame();
    overlay.replaceChildren();

    const sheet = make(
      'div',
      overlay,
      `max-width:380px;margin:48px auto 0;padding:14px;border-radius:22px;background:${theme};`
    );

    make(
      'h2',
      sheet,
      'margin-bottom:12px;color:#fff;',
      title
    );

    return make(
      'div',
      sheet,
      'display:grid;grid-template-columns:1fr 1fr;gap:10px;'
    );
  }

  const card = (grid, text, action, disabled = false) => {
    const b = make('button', grid, CARD, text);
    b.disabled = disabled;
    b.addEventListener('click', action);

    if (disabled) {
      b.style.opacity = '0.45';
    }

    return b;
  };

  const back = (grid, label, action) => {
    card(grid, label, action).style.gridColumn = '1 / -1';
  };

  function screen(title) {
    stopGame();
    overlay.replaceChildren();

    make(
      'h2',
      overlay,
      'margin-bottom:8px;',
      title
    );

    make(
      'p',
      overlay,
      'margin-top:28px;'
    );
  }

  // ===== パソコンメニュー =====
  function menu() {
    const g = page(
      '💻 そうちゃんのパソコン',
      '#2f5d7c'
    );

    card(g, '🛍\nネット通販', () => shop());

    card(g, '🎮\nミニゲーム', miniGame);

    back(g, 'とじる', close);
  }

  // ===== レジメニュー =====
  function registerShop() {
    const g = page(
      '🏪 そうちゃんマート',
      '#2f7a5a'
    );

    card(
      g,
      '🍚\nごはん売り場\n（🪙コイン）',
      foodShop
    );

    card(
      g,
      '✨\n特別コーナー\n（⭐メダル）',
      () => shop(
        KOKA_ITEMS,
        'koka',
        '⭐',
        '⭐ メダル交換所',
        registerShop
      )
    );

    // ★ update.mjs で追加するキッチン用品・食材売り場
    card(
      g,
      '🍳\nキッチン用品・食材',
      kitchenShop
    );

    back(g, 'とじる', close);
  }

  // ===== ごはん売り場 =====
  function foodShop() {
    const g = page(
      '🍚 ごはん売り場',
      '#2f7a5a'
    );

    save.food ||= {};

    for (const food of FOODS) {
      card(
        g,
        `${ICONS[food.id]}\n${food.name}\n🪙${food.price}　持ち${save.food[food.id] || 0}`,
        () => {
          if (save.coins < food.price) return;

          save.coins -= food.price;

          save.food[food.id] =
            (save.food[food.id] || 0) + 1;

          store();
          foodShop();
        },
        save.coins < food.price
      );
    }

    back(g, 'もどる', registerShop);
  }

  // ===== キッチン用品・食材売り場 =====
  function kitchenShop() {
    const g = page(
      '🍳 キッチン用品・食材',
      '#8a5942'
    );

    save.kitchen ||= {};

    const items = [
      {
        id: 'meat',
        name: 'お肉',
        icon: '🥩',
        price: 8,
        money: 'coins',
        unit: '🪙',
        reusable: false
      },
      {
        id: 'egg',
        name: 'たまご',
        icon: '🥚',
        price: 3,
        money: 'coins',
        unit: '🪙',
        reusable: false
      },
      {
        id: 'pan',
        name: 'フライパン',
        icon: '🍳',
        price: 30,
        money: 'coins',
        unit: '🪙',
        reusable: true
      },
      {
        id: 'pot',
        name: 'お鍋',
        icon: '🍲',
        price: 3,
        money: 'koka',
        unit: '⭐',
        reusable: true
      }
    ];

    for (const item of items) {
      const have = save.kitchen[item.id] || 0;

      const owned =
        item.reusable && have > 0;

      const insufficient =
        save[item.money] < item.price;

      let label;

      if (owned) {
        label =
          `${item.icon}\n${item.name}\n✅ 所持済み`;
      } else {
        label =
          `${item.icon}\n${item.name}\n${item.unit}${item.price}\n所持数：${have}`;
      }

      card(
        g,
        label,
        () => {
          // 購入時にも所持金を確認
          if (save[item.money] < item.price) return;

          // 調理器具は1つ持っていれば購入不可
          if (item.reusable && save.kitchen[item.id] > 0) {
            return;
          }

          // お金を支払う
          save[item.money] -= item.price;

          // キッチンの在庫を増やす
          save.kitchen[item.id] =
            (save.kitchen[item.id] || 0) + 1;

          store();

          // 購入後に画面を更新
          kitchenShop();
        },
        insufficient || owned
      );
    }

    back(g, 'もどる', registerShop);
  }

  // ===== アクセサリーショップ =====
  function shop(
    list = ITEMS,
    money = 'coins',
    unit = '🪙',
    title = '🛍 ネット通販',
    prev = menu
  ) {
    const g = page(
      title,
      money === 'koka'
        ? '#6a4a8a'
        : '#2f5d7c'
    );

    for (const item of list) {
      const owned =
        save.owned.includes(item.id);

      const on =
        save.on.includes(item.id);

      card(
        g,
        `${ICONS[item.id]}\n${item.name}\n${
          owned
            ? (on ? '✅ つけている' : 'つける')
            : `${unit}${item.price}`
        }`,
        () => {
          if (!owned) {
            if (save[money] < item.price) return;

            save[money] -= item.price;

            save.owned.push(item.id);

            achieve('shop');

            if (item.id === 'crown') {
              achieve('crown');
            }

            wear(item);
          } else if (on) {
            save.on = save.on.filter(
              (id) => id !== item.id
            );
          } else {
            wear(item);
          }

          store();
          refresh();

          shop(
            list,
            money,
            unit,
            title,
            prev
          );
        },
        !owned && save[money] < item.price
      );
    }

    back(
      g,
      prev === close ? 'とじる' : 'もどる',
      prev
    );
  }

  return {
    screen,
    menu,
    registerShop,
    foodShop,
    kitchenShop,
    shop
  };
}
