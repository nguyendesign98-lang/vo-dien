# Prompt vẽ nhân vật — Đợt 1: Vô Diện & Dị Thể Rết

File này để dán vào ChatGPT (hoặc công cụ vẽ ảnh khác).
**Phần giải thích viết tiếng Việt; prompt viết tiếng Anh** vì máy vẽ hiểu tiếng Anh chính xác hơn.

---

## Quy trình

1. **Vẽ ảnh tham chiếu `vodien-ref` trước.** Vẽ lại tới khi thật ưng ý: đây là "bản gốc" của nhân vật.
2. Với **mỗi ảnh sau**, gửi kèm ảnh `vodien-ref` (hoặc `ret-idle` với con Rết) rồi dán prompt.
3. Mỗi ảnh tải về, đặt tên đúng như trong file này, rồi gửi lại cho mình.
4. Nếu kết quả lệch, dùng các câu sửa ở cuối file.

**Quy cách chung cho mọi ảnh nhân vật**
- Ảnh dọc **2:3** (ví dụ 1024×1536).
- **Nền trong suốt.** Nếu không được thì dùng nền **hồng tím trơn #FF00FF**, mình sẽ tự tách. (Không dùng nền xanh lá, vì con Rết có màu xanh.)
- Nhân vật ở giữa ảnh, cao khoảng 85% khung hình. **Chân (hoặc phần thân dưới) chạm cùng một chỗ, cách mép dưới một chút**, ở mọi tư thế.
- Không có chữ, không có logo, không có chữ ký.

---

## Đoạn phong cách chung

Mọi prompt bên dưới đều đã chèn sẵn đoạn này. Ghi ra đây để bạn biết, và để dùng lại cho các đợt sau.

```
Style: dark Vietnamese urban-noir comic art, painterly digital illustration with strong ink outlines, cinematic rim lighting, muted near-black palette with accents of crimson red and electric cyan, gritty and grounded, rain-soaked Saigon mood. Game sprite: single character only, centered, full body, consistent proportions, transparent background, no text, no watermark, no logo.
```

---

## PHẦN A — VÔ DIỆN

**Thiết kế cố định (không được đổi giữa các ảnh):**
- Giáp đen mờ, ôm sát, dáng người gầy rắn của một shipper 24 tuổi. Không quá to con.
- Các đường sáng mảnh màu xanh cyan chạy dọc giáp.
- **Mũ trơn, không có miệng, không có mũi, chỉ có hai khe mắt hẹp màu đỏ.** Trên đỉnh mũ có hai vây cong nhỏ.
- Khăn rằn caro đỏ đen quấn quanh cổ.
- Thắt lưng kim loại đen, khóa ở giữa có hình một cái miệng đang há (chiếc đai Ngạ).

> ⚠️ **Tránh giống Kamen Rider:** không có mắt kép to, không có sừng chữ V, không có ăng-ten côn trùng. Bản sắc của Vô Diện là *mặt nạ trơn không mặt* và *khăn rằn*.

> ✂️ **Khăn rằn được tách riêng.** Ở các ảnh tư thế (A1–A4), khăn chỉ quấn quanh cổ, **không có đuôi khăn bay**. Đuôi khăn sẽ vẽ riêng ở ảnh A5 để mình cho nó bay bằng code.

### A0 · `vodien-ref.png` — Ảnh tham chiếu (vẽ đầu tiên)
Dùng làm bản gốc, đồng thời làm hình cho màn hình tiêu đề.
```
Character design reference sheet of an original anti-hero called "Vo Dien" (The Faceless): front view and back view side by side, full body, standing neutral. A lean 24-year-old Vietnamese delivery rider transformed into armor: sleek matte-black form-fitting armor with thin glowing electric-cyan circuit lines, a completely smooth faceless helmet with no mouth and no nose, only two narrow slanted glowing crimson eye slits, two small curved fins on top of the helmet. A red-and-black checkered Vietnamese "khan ran" scarf wrapped around the neck with long tails flowing. A black metal belt whose central buckle is shaped like an open fanged mouth. Not a Kamen Rider: no compound bug eyes, no V-shaped horns, no antennae.
Style: dark Vietnamese urban-noir comic art, painterly digital illustration with strong ink outlines, cinematic rim lighting, muted near-black palette with accents of crimson red and electric cyan, gritty and grounded. Plain light-grey background, no text, no watermark.
```

### A1 · `vodien-idle.png` — Thủ thế (nhìn từ sau lưng)
```
Use the attached image as the exact character reference: same armor, same helmet, same colors, same proportions. Draw this character seen from BEHIND and slightly above, third-person over-the-shoulder game camera, full body, in a ready fighting stance: feet apart, knees slightly bent, fists raised. We see his back, the back of the helmet with the two small fins, and the glowing cyan lines on the back armor. The checkered red-and-black scarf is only wrapped tightly around the neck, with NO loose scarf tails.
Style: dark Vietnamese urban-noir comic art, painterly digital illustration with strong ink outlines, cinematic rim lighting, muted near-black palette with accents of crimson red and electric cyan. Game sprite: single character only, centered, full body, transparent background, no text, no watermark.
```

### A2 · `vodien-dodge.png` — Né sang bên (nhìn từ sau lưng)
Chỉ cần vẽ né sang **trái**, mình lật ảnh để có tư thế né phải.
```
Use the attached image as the exact character reference: same armor, same helmet, same colors, same proportions. Seen from BEHIND and slightly above, same camera as a third-person game. The character performs a fast side-step dodge to the LEFT: body leaning hard to the left, weight on the left leg, right leg sliding, arms tucked in, a sense of speed. The scarf is only wrapped around the neck, NO loose scarf tails. Feet near the bottom of the frame at the same height as a standing pose.
Style: dark Vietnamese urban-noir comic art, painterly digital illustration with strong ink outlines, cinematic rim lighting, muted near-black palette with accents of crimson red and electric cyan. Game sprite: single character only, full body, transparent background, no text, no watermark.
```

### A3 · `vodien-guard.png` — Đỡ đòn / phản đòn (nhìn từ sau lưng)
```
Use the attached image as the exact character reference: same armor, same helmet, same colors, same proportions. Seen from BEHIND and slightly above, third-person game camera. The character braces to block a heavy blow coming from in front: forearms crossed and raised above the head, legs planted wide, cyan lines on the arms glowing brighter, small cyan sparks bursting from the forearms. The scarf is only wrapped around the neck, NO loose scarf tails.
Style: dark Vietnamese urban-noir comic art, painterly digital illustration with strong ink outlines, cinematic rim lighting, muted near-black palette with accents of crimson red and electric cyan. Game sprite: single character only, full body, transparent background, no text, no watermark.
```

### A4 · `vodien-kick.png` — Cước Vô Diện (nhìn từ sau lưng)
```
Use the attached image as the exact character reference: same armor, same helmet, same colors, same proportions. Seen from BEHIND and below, the character leaps upward and forward into a powerful flying kick aimed away from the camera toward an enemy in the distance: one leg fully extended forward, the other bent, body twisted, a trail of crimson-red energy flaring around the kicking leg and the belt buckle. The scarf is only wrapped around the neck, NO loose scarf tails.
Style: dark Vietnamese urban-noir comic art, painterly digital illustration with strong ink outlines, cinematic rim lighting, muted near-black palette with accents of crimson red and electric cyan. Game sprite: single character only, full body, transparent background, no text, no watermark.
```

### A5 · `vodien-scarf.png` — Đuôi khăn rằn (phần tách riêng)
```
A single long tail of a Vietnamese "khan ran" scarf, red-and-black checkered cotton, slightly frayed at the end, laid out STRAIGHT and FLAT horizontally from left to right, with no folds or twists, as a separate game asset. The left end is cut cleanly (it attaches to the neck), the right end is frayed. Same painterly ink comic style and lighting as the attached character. Transparent background, nothing else in the image, no text.
```

---

## PHẦN B — DỊ THỂ RẾT

**Thiết kế cố định:**
- Từng là **một công nhân xây dựng gầy gò**, bị con chip Thiên Nhãn biến thành quái vật.
- Nửa trên còn dáng người (vai, cánh tay biến dạng thành móng vuốt), nửa dưới hóa thành **thân rết dài nhiều đốt**, có hàng chục cái chân nhọn.
- Lớp vỏ màu **xanh lục độc**, ánh dầu. Trên thân vẫn còn **mảnh áo phản quang cam** và **mũ bảo hộ vàng bị vỡ**: dấu vết của con người cũ.
- Hai càng hàm lớn ở miệng. Mắt phát sáng màu vàng nhạt.
- Ở bên cổ có **một con chip nhỏ phát sáng màu xanh cyan**, cắm vào da. Chi tiết quan trọng của cốt truyện, phải luôn nhìn thấy được.
- Ghê rợn nhưng **gợi buồn**, không máu me quá đà.

Mọi ảnh con Rết đều nhìn **từ phía trước, máy quay hơi thấp**, quái vật quay mặt về phía người chơi.

### B1 · `ret-idle.png` — Thủ thế (vẽ đầu tiên, làm tham chiếu cho con Rết)
```
Original monster design for a game: "Di The Ret", a giant centipede mutant that used to be a thin Vietnamese construction worker. Front view facing the camera, slightly low angle. The upper body is still roughly human (shoulders, a twisted human torso, arms mutated into long claws) fused into a long segmented centipede body coiled on the ground behind it, with dozens of sharp legs. Toxic olive-green chitin shell with an oily sheen. Torn remains of an orange high-visibility safety vest and a cracked yellow hard hat are still stuck to its body. Large mandibles, pale yellow glowing eyes. A small glowing electric-cyan microchip is implanted on the side of its neck, clearly visible. Pose: reared up, coiled and ready, claws open. Creepy and tragic, not gory.
Style: dark Vietnamese urban-noir comic art, painterly digital illustration with strong ink outlines, cinematic rim lighting, muted near-black palette with toxic green and electric cyan accents. Game sprite: single creature only, centered, whole body visible, transparent background, no text, no watermark.
```

### B2 · `ret-windup.png` — Lấy đà ra đòn
```
Use the attached image as the exact creature reference: same design, same colors, same vest and hard-hat remains, same cyan chip on the neck, same size in frame. Front view, slightly low angle. The creature rears back and up to strike: body pulled back, claws raised high, mandibles wide open, legs splayed, the cyan chip glowing intensely, eyes turning red. Tense anticipation right before an attack.
Style: dark Vietnamese urban-noir comic art, painterly digital illustration with strong ink outlines, cinematic rim lighting. Game sprite: single creature only, whole body visible, transparent background, no text, no watermark.
```

### B3 · `ret-hit.png` — Trúng đòn / choáng
```
Use the attached image as the exact creature reference: same design, same colors, same vest and hard-hat remains, same cyan chip on the neck, same size in frame. Front view, slightly low angle. The creature recoils from a heavy hit: head snapped to one side, body twisted, claws flailing, a few shell fragments flying off, the cyan chip flickering. Dazed.
Style: dark Vietnamese urban-noir comic art, painterly digital illustration with strong ink outlines, cinematic rim lighting. Game sprite: single creature only, whole body visible, transparent background, no text, no watermark.
```

### B4 · `ret-down.png` — Gục ngã
```
Use the attached image as the exact creature reference: same design, same colors, same vest and hard-hat remains, same size in frame. Front view, slightly low angle. The creature has collapsed onto the ground, the centipede body limp, the chitin shell cracking open across the chest and face, revealing the pale face of an exhausted thin human man inside, eyes closed, breathing. The cyan chip on the neck has gone dark. Sad and quiet, not gory.
Style: dark Vietnamese urban-noir comic art, painterly digital illustration with strong ink outlines, soft cold rim lighting. Game sprite: single creature only, whole body visible, transparent background, no text, no watermark.
```

---

## Câu sửa nhanh khi kết quả lệch

| Vấn đề | Dán thêm câu này |
|---|---|
| Nhân vật bị đổi thiết kế | `Keep EXACTLY the same character design as the attached image; only change the pose.` |
| Giống Kamen Rider quá | `Remove any compound eyes, V-shaped horns or antennae. The helmet must be smooth and faceless with only two narrow red eye slits.` |
| Có đuôi khăn ở ảnh tư thế | `The scarf must be tightly wrapped around the neck only, with no loose tails at all.` |
| Không nhìn từ sau lưng | `The camera is BEHIND the character; we must not see the face or front of the helmet.` |
| Không có nền trong suốt | `Put the character on a flat solid #FF00FF magenta background, with no shadows on the background.` |
| Bị cắt mất chân hoặc đuôi | `Show the entire body inside the frame with empty margin around it; nothing cropped.` |
| Có chữ hoặc watermark | `Absolutely no text, letters, signature or watermark anywhere.` |

---

## Danh sách ảnh cần gửi lại

- [ ] `vodien-ref.png`
- [ ] `vodien-idle.png`
- [ ] `vodien-dodge.png`
- [ ] `vodien-guard.png`
- [ ] `vodien-kick.png`
- [ ] `vodien-scarf.png`
- [ ] `ret-idle.png`
- [ ] `ret-windup.png`
- [ ] `ret-hit.png`
- [ ] `ret-down.png`
