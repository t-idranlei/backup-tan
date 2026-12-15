import sys
from rembg import remove, new_session
from PIL import Image
import io

def process_image(input_path, output_path, mode='signature'):
    try:
        with open(input_path, 'rb') as f:
            input_data = f.read()

        session = new_session("u2net")
        output_data = remove(input_data, session=session)

        img = Image.open(io.BytesIO(output_data)).convert("RGBA")

        if mode == 'photo':
            target_size = 600
            img = img.resize((target_size, target_size), Image.LANCZOS)

            background = Image.new("RGB", (target_size, target_size), (255, 255, 255))
            background.paste(img, (0, 0), img)
            background.save(output_path, "JPEG", quality=95)
        else:
            target_width = 400
            target_height = 150
            img.thumbnail((target_width, target_height), Image.LANCZOS)

            canvas = Image.new("RGBA", (target_width, target_height), (255, 255, 255, 0))
            x = (target_width - img.width) // 2
            y = (target_height - img.height) // 2
            canvas.paste(img, (x, y), img)

            canvas.save(output_path, "PNG", optimize=True)

        print(f"SUCCESS: {output_path}")
        return 0
    except Exception as e:
        print(f"ERROR: {str(e)}", file=sys.stderr)
        return 1

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python remove_bg.py <input> <output> [mode]", file=sys.stderr)
        sys.exit(1)

    input_path = sys.argv[1]
    output_path = sys.argv[2]
    mode = sys.argv[3] if len(sys.argv) > 3 else 'signature'

    sys.exit(process_image(input_path, output_path, mode))