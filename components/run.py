import time
import random
from tqdm import tqdm

def fake_upload_simulation():
    filename = "CircularProgress.tsx"
    print(f"[+] بدء رفع الملف: {filename}")
    print("[+] اضغط Ctrl+C في أي وقت لإيقاف المحاكاة.\n")

    total = 1024 * 1024  # 1 TB وهمي

    with tqdm(
        unit='MB',
        unit_scale=True,
        unit_divisor=1024,
        desc="جاري الرفع",
        bar_format='{desc}: {percentage:3.0f}%|{bar}| {n_fmt}/{total_fmt} '
                   '[{elapsed}<{remaining}, {rate_fmt}]',
        total=total
    ) as pbar:

        try:
            # يبدأ من 85%
            pbar.update(total * 0.85)

            while True:
                fake_chunk = random.uniform(2, 8)
                pbar.update(fake_chunk)

                time.sleep(0.5)

        except KeyboardInterrupt:
            print("\n\n[!] تم إيقاف محاكاة الرفع يدوياً.")


if __name__ == "__main__":
    fake_upload_simulation()