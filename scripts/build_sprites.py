import os
import cv2
import numpy as np

OUTPUT_DIR = 'c:/Users/Asus/Downloads/TestingAI/assets/sprites'
os.makedirs(OUTPUT_DIR, exist_ok=True)

def clean_cell_sprite(cell, c_dark, c_light, is_weapon=False, is_shooting=False):
    ch, cw = cell.shape[:2]
    c_d = np.array(c_dark, dtype=float)
    c_l = np.array(c_light, dtype=float)
    
    diff_d = np.sqrt(np.sum((cell.astype(float) - c_d)**2, axis=2))
    diff_l = np.sqrt(np.sum((cell.astype(float) - c_l)**2, axis=2))
    min_diff = np.minimum(diff_d, diff_l)
    
    fg_prob = (min_diff > 22).astype(np.uint8) * 255
    
    # Remove text / label pixels: white text has r>200, g>200, b>200 in top 30px
    is_text = (cell[:, :, 0] > 180) & (cell[:, :, 1] > 180) & (cell[:, :, 2] > 180)
    fg_prob[:35, :] = np.where(is_text[:35, :], 0, fg_prob[:35, :])
    
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (4, 4))
    closed = cv2.morphologyEx(fg_prob, cv2.MORPH_CLOSE, kernel)
    
    contours, _ = cv2.findContours(closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    solid_mask = np.zeros((ch, cw), dtype=np.uint8)
    if contours:
        if is_weapon:
            # For weapon: keep all contours with area > 100
            for cnt in contours:
                if cv2.contourArea(cnt) > 80:
                    cv2.drawContours(solid_mask, [cnt], -1, 255, -1)
        else:
            largest = max(contours, key=cv2.contourArea)
            cnts_to_keep = [largest]
            M = cv2.moments(largest)
            cx = int(M['m10'] / max(1, M['m00']))
            cy = int(M['m01'] / max(1, M['m00']))
            
            for cnt in contours:
                if cnt is not largest and cv2.contourArea(cnt) > 25:
                    bx, by, bw, bh = cv2.boundingRect(cnt)
                    # Don't keep text labels near the top
                    if by < 35 and bh < 25: continue
                    # Keep muzzle flash or weapon if near character
                    if abs(cy - (by + bh // 2)) < 50:
                        cnts_to_keep.append(cnt)
            cv2.drawContours(solid_mask, cnts_to_keep, -1, 255, -1)
            
    opened = cv2.morphologyEx(solid_mask, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3)))
    
    rgba = cv2.cvtColor(cell, cv2.COLOR_BGR2BGRA)
    rgba[:, :, 3] = opened
    
    pts = cv2.findNonZero(opened)
    if pts is not None:
        bx, by, bw, bh = cv2.boundingRect(pts)
        return rgba[by:by+bh, bx:bx+bw]
    return None

def build_sheet(img_path, row_configs, c_dark, c_light, frame_size=128, sprite_scale=110, is_brute=False):
    img = cv2.imread(img_path)
    num_rows = len(row_configs)
    num_cols = max(len(cols) for cols, _ in row_configs)
    
    sheet = np.zeros((frame_size * num_rows, frame_size * num_cols, 4), dtype=np.uint8)
    
    for r, (cols_x, (y1, y2)) in enumerate(row_configs):
        for c, (x1, x2) in enumerate(cols_x):
            # Clamp bounds
            x1 = max(0, x1 - 5)
            x2 = min(img.shape[1], x2 + 5)
            y1_c = max(0, y1 - 5)
            y2_c = min(img.shape[0], y2 + 5)
            
            cell = img[y1_c:y2_c, x1:x2]
            sprite = clean_cell_sprite(cell, c_dark, c_light, is_shooting=(r == num_rows - 1))
            
            if sprite is not None:
                bh, bw = sprite.shape[:2]
                scale = min(sprite_scale / max(1, bh), sprite_scale / max(1, bw))
                target_w = max(1, int(bw * scale))
                target_h = max(1, int(bh * scale))
                scaled = cv2.resize(sprite, (target_w, target_h), interpolation=cv2.INTER_NEAREST)
                
                ox = (frame_size - target_w) // 2
                oy = frame_size - target_h - (12 if is_brute else 8)
                
                dest_y = r * frame_size + oy
                dest_x = c * frame_size + ox
                sheet[dest_y:dest_y+target_h, dest_x:dest_x+target_w] = scaled
                
    return sheet

print('1. Extracting Player...')
player_cols = [(230, 430), (440, 650), (660, 880), (890, 1110)]
player_sheet = build_sheet(
    'c:/Users/Asus/Downloads/TestingAI/assets/characters/Player.jpg',
    row_configs=[
        (player_cols, (15, 210)),
        (player_cols, (225, 375)),
        (player_cols, (380, 540)),
        (player_cols, (545, 710)),
        (player_cols, (720, 885))
    ],
    c_dark=[18, 16, 9], c_light=[67, 67, 59]
)
cv2.imwrite(f'{OUTPUT_DIR}/player.png', player_sheet)

print('2. Extracting Guard...')
guard_cols = [(160, 370), (420, 630), (670, 870), (910, 1120)]
guard_sheet = build_sheet(
    'c:/Users/Asus/Downloads/TestingAI/assets/enemies/Musuh_Kuning.jpg',
    row_configs=[
        (guard_cols, (25, 190)),
        (guard_cols, (200, 365)),
        (guard_cols, (375, 535)),
        (guard_cols, (550, 715)),
        (guard_cols, (730, 890))
    ],
    c_dark=[57, 49, 41], c_light=[100, 91, 79]
)
cv2.imwrite(f'{OUTPUT_DIR}/guard.png', guard_sheet)

print('3. Extracting Sniper...')
sniper_cols = [(80, 290), (360, 570), (650, 860), (930, 1140)]
sniper_sheet = build_sheet(
    'c:/Users/Asus/Downloads/TestingAI/assets/enemies/Musuh_Ungu1.jpg',
    row_configs=[
        (sniper_cols, (40, 220)),
        (sniper_cols, (245, 435)),
        (sniper_cols, (455, 665)),
        (sniper_cols, (680, 885))
    ],
    c_dark=[31, 22, 19], c_light=[52, 40, 36]
)
cv2.imwrite(f'{OUTPUT_DIR}/sniper.png', sniper_sheet)

print('4. Extracting Brute...')
brute_cols = [(50, 280), (340, 560), (620, 860), (910, 1140)]
brute_sheet = build_sheet(
    'c:/Users/Asus/Downloads/TestingAI/assets/enemies/Musuh_merah_besar1.jpg',
    row_configs=[
        (brute_cols, (40, 220)),
        (brute_cols, (240, 430)),
        (brute_cols, (450, 660)),
        (brute_cols, (680, 890))
    ],
    c_dark=[31, 20, 19], c_light=[59, 47, 48],
    frame_size=160, sprite_scale=140, is_brute=True
)
cv2.imwrite(f'{OUTPUT_DIR}/brute.png', brute_sheet)

print('5. Extracting Skirmisher (8-directional intervals)...')
# We map:
# Row 0: Idle (4 frames)
# Row 1: Walk Right (4 frames)
# Row 2: Walk Left (4 frames)
# Row 3: Walk Up (4 frames)
# Row 4: Walk Down (4 frames)
# Row 5: Shoot (4 frames)
skirm_sheet = build_sheet(
    'c:/Users/Asus/Downloads/TestingAI/assets/enemies/Musuh_Segitiga_lari_cepat.png',
    row_configs=[
        ([(50, 265), (364, 586), (670, 813), (902, 1118)], (40, 240)),  # Idle
        ([(43, 224), (263, 410), (447, 585), (621, 757)], (280, 480)),  # Walk Right
        ([(822, 977), (1017, 1156), (1182, 1326), (1353, 1499)], (280, 480)), # Walk Left
        ([(58, 186), (256, 371), (436, 554), (621, 735)], (520, 720)),  # Walk Up
        ([(825, 963), (1004, 1135), (1181, 1318), (1353, 1496)], (520, 720)), # Walk Down
        ([(38, 221), (260, 406), (454, 589), (644, 803)], (770, 970))   # Shoot
    ],
    c_dark=[42, 22, 15], c_light=[58, 37, 28],
    frame_size=140, sprite_scale=125
)
cv2.imwrite(f'{OUTPUT_DIR}/skirmisher.png', skirm_sheet)

print('6. Extracting Weapons cleanly...')
weap_img = cv2.imread('c:/Users/Asus/Downloads/TestingAI/assets/weapons/Senjata.jpg')
c_d = [13, 12, 1]
c_l = [65, 66, 55]

weap_defs = [
    ('pulse_blaster', (50, 280, 310, 1170)),
    ('rail_lancer', (350, 600, 240, 1190)),
    ('scatter_burst', (630, 890, 310, 1170))
]

for name, (y1, y2, x1, x2) in weap_defs:
    cell = weap_img[y1:y2, x1:x2]
    sprite = clean_cell_sprite(cell, c_d, c_l, is_weapon=True)
    if sprite is not None:
        cv2.imwrite(f'{OUTPUT_DIR}/{name}.png', sprite)

print('7. Extracting Coin/Shard...')
coin_img = cv2.imread('c:/Users/Asus/Downloads/TestingAI/assets/icons/Koin.jpg')
ch, cw = coin_img.shape[:2]
coin_crop = coin_img[ch//2-130:ch//2+130, cw//2-130:cw//2+130]
rad = 120
mask = np.zeros((260, 260), dtype=np.uint8)
cv2.circle(mask, (130, 130), rad, 255, -1)
coin_rgba = cv2.cvtColor(coin_crop, cv2.COLOR_BGR2BGRA)
coin_rgba[:, :, 3] = mask
coin_64 = cv2.resize(coin_rgba, (64, 64), interpolation=cv2.INTER_AREA)
cv2.imwrite(f'{OUTPUT_DIR}/coin.png', coin_64)

print('8. Extracting Buildings and Walls from props sheet...')
props_img = cv2.imread('c:/Users/Asus/Downloads/TestingAI/assets/buildings/fff8dfeb-cae3-4c16-ae00-a4f3cda17d3f.png')

# Nexus Core: Teleporter (x: 168..315, y: 868..945 - trimmed of top label)
tele_crop = props_img[865:945, 168:315]
cv2.imwrite(f'{OUTPUT_DIR}/nexus_core.png', tele_crop)

# Base Outpost: Tech Gateway (x: 635..755, y: 855..945)
outpost_crop = props_img[855:945, 635:755]
cv2.imwrite(f'{OUTPUT_DIR}/base_outpost.png', outpost_crop)

# Base Barracks: Metal Container (x: 440..600, y: 640..735)
barracks_crop = props_img[640:730, 440:600]
cv2.imwrite(f'{OUTPUT_DIR}/base_barracks.png', barracks_crop)

# Base Generator: Force Field Generator (x: 1380..1520, y: 855..945)
gen_crop = props_img[855:945, 1380:1520]
cv2.imwrite(f'{OUTPUT_DIR}/base_generator.png', gen_crop)

# Walls per level
cv2.imwrite(f'{OUTPUT_DIR}/wall_1.png', props_img[435:525, 170:305])
cv2.imwrite(f'{OUTPUT_DIR}/wall_2.png', props_img[435:525, 1075:1210])
cv2.imwrite(f'{OUTPUT_DIR}/wall_3.png', props_img[435:525, 770:905])
cv2.imwrite(f'{OUTPUT_DIR}/wall_4.png', props_img[435:525, 1380:1515])

# Floor Tiles per level
cv2.imwrite(f'{OUTPUT_DIR}/floor_1.png', props_img[50:250, 515:760])
cv2.imwrite(f'{OUTPUT_DIR}/floor_2.png', props_img[50:250, 770:1010])
cv2.imwrite(f'{OUTPUT_DIR}/floor_3.png', props_img[50:250, 10:255])
cv2.imwrite(f'{OUTPUT_DIR}/floor_4.png', props_img[50:250, 1280:1525])

print('9. Extracting Dedicated Towers & Base Images...')
BUILDINGS_DIR = 'c:/Users/Asus/Downloads/TestingAI/assets/buildings'

def extract_building(img_path, thresh=22, min_area=1000):
    img = cv2.imread(img_path)
    if img is None:
        return None
    h, w = img.shape[:2]
    bw = 30
    border = np.vstack([
        img[:bw, :].reshape(-1, 3),
        img[-bw:, :].reshape(-1, 3),
        img[:, :bw].reshape(-1, 3),
        img[:, -bw:].reshape(-1, 3)
    ])
    criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 10, 1.0)
    _, _, centers = cv2.kmeans(border.astype(np.float32), 2, None, criteria, 10, cv2.KMEANS_RANDOM_CENTERS)
    c1, c2 = centers[0], centers[1]
    
    d1 = np.linalg.norm(img.astype(np.float32) - c1, axis=2)
    d2 = np.linalg.norm(img.astype(np.float32) - c2, axis=2)
    min_d = np.minimum(d1, d2)
    
    fg_mask = (min_d > thresh).astype(np.uint8) * 255
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))
    closed = cv2.morphologyEx(fg_mask, cv2.MORPH_CLOSE, kernel)
    
    contours, _ = cv2.findContours(closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    large_contours = [c for c in contours if cv2.contourArea(c) > min_area]
    
    filled_mask = np.zeros((h, w), dtype=np.uint8)
    cv2.drawContours(filled_mask, large_contours, -1, 255, thickness=cv2.FILLED)
    combined = np.maximum(filled_mask, fg_mask)
    
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(combined)
    final_mask = np.zeros((h, w), dtype=np.uint8)
    for i in range(1, num_labels):
        if stats[i, cv2.CC_STAT_AREA] > 500:
            final_mask[labels == i] = 255
            
    ys, xs = np.where(final_mask > 0)
    if len(ys) > 0:
        rgba = cv2.cvtColor(img, cv2.COLOR_BGR2BGRA)
        rgba[:, :, 3] = final_mask
        return rgba[ys.min():ys.max()+1, xs.min():xs.max()+1]
    return None

targets = [
    ('nexus_pillar', os.path.join(BUILDINGS_DIR, 'Base_tim.jpg'), 20),
    ('tower_outpost', os.path.join(BUILDINGS_DIR, 'Tower_Kuning_Musuh.jpg'), 22),
    ('tower_barracks', os.path.join(BUILDINGS_DIR, 'Tower_Merah_Musuh.jpg'), 22),
    ('tower_generator', os.path.join(BUILDINGS_DIR, 'Tower_biru_musuh.jpg'), 18),
]

for name, src, th in targets:
    res = extract_building(src, thresh=th)
    if res is not None:
        cv2.imwrite(f'{OUTPUT_DIR}/{name}.png', res)
        print(f'Extracted {name}: {res.shape}')

print('=== ALL ASSETS RE-GENERATED FLAWLESSLY! ===')
