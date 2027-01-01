"""楞伽經（四卷本）。篇幅長，分兩檔撰寫"""
from lengqie1 import S1, S2
from lengqie2 import S3, S4
LENGQIE = dict(id="lengqie", cbeta="T0670", title="楞伽阿跋多羅寶經", shortTitle="楞伽經",
 translator="劉宋 · 求那跋陀羅 譯", source="《大正新脩大藏經》第 16 冊，No. 670", comm="T1789",
 intro="達摩祖師傳給二祖慧可的經典，禪宗與唯識學共同尊重。佛在海邊的楞伽山，回答大慧菩薩一百多個問題，反覆說明一件事：我們所見的世界，都是自心所現；風停了，浪便平，海一直都在。",
 foot="本經文字古奧，素稱難讀。白話為意譯，重複的列舉與長偈略作濃縮。初讀可先看「心海與識浪」、「漸熟的果，頓照的鏡」、「指與月」、「如恆河的沙」幾節。經文中「性、非性」即有、無；「妄想」即虛妄分別。",
 blocks=[(1, i) for i in range(16, 96)] + [(2, i) for i in range(3, 116)] + [(3, i) for i in range(3, 107)] + [(4, i) for i in range(3, 87)],
 sections=S1 + S2 + S3 + S4)
