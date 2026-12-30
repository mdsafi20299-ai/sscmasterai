# SSC Master AI — Local Blender Starter Kit

এই ফোল্ডারটি SSC Master AI-এর পাঁচটি 3D গেমের জন্য Local Blender asset preparation pipeline রাখে।

## Five game worlds
1. Street Fighter Arena — non-graphic timing, block ও dodge practice.
2. Flight School — fictional non-combat flight navigation.
3. Urban Rider — motorcycle racing environment.
4. City Grand Prix — car racing environment.
5. The Learning Trail — educational exploration.

## কী আছে
- প্রতিটি world-এর জন্য আলাদা Blender Python import/setup script।
- GLB asset filename manifest।
- EEVEE render configuration, scene collection organization, `.blend` save এবং review GLB export steps।

## কী এখনো নেই
- এই commit-এ কোনো GLB binary asset বা `.blend` project অন্তর্ভুক্ত নেই।
- Blender runtime এখানে চালানো/রেন্ডার করা হয়নি; তাই script execution ও visual output এখনো verified নয়।
- এগুলো SSC Master AI-এর বিদ্যমান Three.js gameplay-এর বিকল্প নয়; GLB assets তৈরি/পরিষ্কার করে পরবর্তীতে web runtime-এ integrate করার pipeline মাত্র।
- Physics, rigging, animation, collision, mission logic, touch QA ও performance profiling আলাদা কাজ।

## ব্যবহার
1. Desktop/laptop-এ Blender install করো (Windows/macOS/Linux)।
2. সংশ্লিষ্ট GLB export-টি `assets/`-এ manifest-এ দেওয়া নাম দিয়ে রাখো।
3. Blender Scripting workspace থেকে matching script চালাও।
4. `output/`-এ editable `.blend` ও review `.glb` পাওয়া যাবে।

Android ফোনে official desktop Blender runtime নেই; ফোন থেকে repository এবং web game preview দেখা যাবে, কিন্তু এই scripts চালানোর জন্য desktop Blender প্রয়োজন।
