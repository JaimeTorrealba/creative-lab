# Prompt History

## 2026-10-05

1. Create a new demo based on:
   https://developer.nvidia.com/gpugems/gpugems2/part-iii-high-quality-rendering/chapter-23-hair-animation-and-rendering-nalu-demo

   Focus only on the hair (not the fins). As always add some tweaks for the tweakpane instance.
   Please try to add tweaks to the shade of the hair, intensity, visible, etc.

   On the demo the character is underwater, let's replicate that, but important is to be able to
   move the head like dragging it

   *Clarifications answered during planning:* name `UnderwaterHair` (bucket T-Z); bare sphere
   rather than a character model; head stays where dropped; ~128 guide strands / ~1500 rendered.

2. Is this code close to the original implementation?
   https://developer.nvidia.com/gpugems/gpugems2/part-iii-high-quality-rendering/chapter-23-hair-animation-and-rendering-nalu-demo

   the movement of the hair looks very buggy, is just jumping like crazy. if you open a chrome
   instance can you record a small video?

   *Clarifications answered during planning:* go the whole way to the chapter — opacity shadow
   maps **and** Marschner lookup textures; offer ribbons **and** line primitives as a Tweakpane
   toggle; record Chrome video both before and after the fix.

## UnderwaterHair startup/drag jumpiness fix — 2026-10-19

1. My latest demo hair (you can check the code changes easily because they are all staged)

   is kind of working BUT the hair is jumping like crazy too sudden when the demo start or when
   you move the ball.... can you open a chrome instance and fix this

2. [@HairDemo.mp4](file:///C:/Users/Jaime/Downloads/HairDemo.mp4) change the name and add it to
   the thumbnails

## Ray Tracing in One Weekend — offline WebGPU images — 2026-10-22 16:24

1. ok we're going to start a new series of demos based on the famouse book
   https://raytracing.github.io/books/RayTracingInOneWeekend.htm

   The first demo is a bit special because we're going to create several images (I think images
   is best than canvases but you can choose otherwise) offline. you need to do this without using
   tres.js or threejs just plain webGPU.

   in a column based layout starting from the image (or canvas) generate we put the title, link
   and a small description of the generated image. ALL the code is on the book please do not come
   with your own custom code, try to keep the architecture and funtions names as in the book,
   create a file under `/utils` for the utility funtions that the book uses, of course use js or
   ts.

   For this first offline demo I want the results of: Image 1 (First PPM image), Image 2 (A
   blue-to-white gradient depending on ray Y coordinate), Image 3 (A simple red sphere), Image 4
   (A sphere colored according to its normal vectors), Image 5 (Resulting render of
   normals-colored sphere with ground) and Image 7 (First render of a diffuse sphere)

   *Clarifications answered during planning:* run on the GPU as WGSL compute; name
   `RayTracingWeekend` (bucket O-S).

2. Approve the plan

## Ray Tracing in One Weekend — all book images + real-time final scene — 2026-10-22 21:04

1. ON the last session, we replicate in web tech "some" images of the famouse book of "Ray Tracing
   in One Weekend" (check the last prompt history) I think instead we can replicate ALL the
   images, do that for me please

2. I make a small mistake we can delete the images #6, #8, #11 #12, #15

3. Now comes the fun, create another demo, entirely based on the book series, most focus on the
   last image, the final render, and make it real time. for now the only thing that needs to move
   is the camera with the WASD keys to make the camera moves, the mouse we can use pointerLock API
   to move the lookAt, and the keys Q to go up and E to go down. do not use threejs

## Ray tracing demos cleanup and real-time accumulation fix — 2026-10-22 22:30

1. let's make some cleaning here. first we can remove the `/raytracing` demo is useless now.

   second the image, from the `/raytracingweekend` we can remove the Image 19: A wide-angle view.

   Third the real time demo `/raytracingweekendrealtime` at any point the scene get stop, it
   always look like is sampling (or in movement even I'm not moving the camera) do we need a max
   sampling? Let's rename the "defocus" for "depth of field"

2. /verify

3. Let's add stat.js to the realtime demo please

4. wait what? sorry do you install a new pkg?? no no let' use something we already have installed,
   I think maybe we can use the current tweakpane to read the FPS?

5. ok put this one on the raytracing thumbnail [pasted screenshot of the RayTracingWeekend gallery]
   And this one on the ray tracing real-time thumbnail (change the name accordengly for both)
   [@raytracing.mp4](file:///C:/Users/Jaime/Downloads/raytracing.mp4)

## Volume rendering demo planning — 2026-10-23 10:00

1. I want to create a new demo based on:
   https://observablehq.com/@mroehlig/3d-volume-rendering-with-webgl-three-js-solution is
   basically a volume texture rendering, can you answer these questions before implementation?

   what type of data does this need to work?

   Can it work with any data?

   Can you create the data

2. I would like the "pawpawsaurus" from the Klacansky's "Open SciVis Datasets", can you create a
   new demo based on it please and the code provided on the article before, if possible make it
   with webGPU and threejs (or tres.js)

## Untagged demos cleanup, new tags and GratingDiffraction WebGPU port — 2026-10-23 11:00

1. Can you search on this repo, for the demos that are untagged, make some suggestions about
   possible new tags, put them on an existing tag, list them here (only name) and/or to be deleted
   (unworked or too old)

2. Thanks let's delete: AudioAnalyser, CSM, InstanceMesh and InstanceMesh2, TwoScenes, VueXYZ,
   Bubble, Glass, Glow, ActionLines, MouseReveal

   Let's add the tags suggested here
   Fragment: ShaderStar
   Basic: RandomMovement, MultiCamera, StencilMask, InfiniteTube
   WebGPU: GaussianSplat

   Let's add a new tags
   Geometry: DestroyGeometry, Ribbon, FollowPath, Minecraft, Voxel
   Image FX: Dissolve, ImageReveal, MultiLayer, VideoFromImages

   Let's migrate GratingDiffraction to webGPU (try improving the overall look and feel) and add it
   to webGPU tag

3. [@VolumeTexture.mp4](file:///C:/Users/Jaime/Downloads/VolumeTexture.mp4) Add it to the
   thumbnail, btw change the name of the demo it should be "VolumeTexture"

4. Can you stage only the file that this demo touched please

## Mipmap Level Measurement demo planning (GPU Gems 2 ch. 28) — 2026-10-28 00:00

1. Let's discuss about what would be the best way to implement this as a demos:
   https://developer.nvidia.com/gpugems/gpugems2/part-iii-high-quality-rendering/chapter-28-mipmap-level-measurement
   (before coding come with the grilling skill) I got the idea but not the actual implementation

2. ask in prompt checking the answer not in text....

3. Explain the tweakpanel to me I barely understand it

4. [@MipmapMeasurement.mp4](file:///C:/Users/Jaime/Downloads/MipmapMeasurement.mp4) Add the video to the thumbanil

## GridDeformation GPGPU demo — 2026-10-31 12:00

1. Create a new demo basedOn: https://github.com/J0SUKE/grid-deformation-effect

   this use gpgpu, fot eh deformation, add a new tag called "gpgpu". use one of the existing image
   on the repo. do it with tres.js and do not forget to add some tweakpanel

2. small one there is an old demo call gpgpuFlowField add it the new gpgpu tag please

3. [@Jaime bboy JT; 31 Oct, 20 23.mp4](file:///C:/Users/Jaime/Downloads/Jaime%20bboy%20JT;%2031%20Oct,%2020%2023.mp4)
   This is the video thumbnail of the new gridDeformation (remember to match the name)

## DreamyParticles GPGPU demo — 2026-10-31 21:00

1. Create a new demo based on: https://github.com/DGFX/codrops-dreamy-particles

   use a model we got already, gpgpu tag

## Voxel demo fix (port of Codrops voxel art tutorial) — 2026-10-31 20:15

1. I got a voxel demo already that convert object on voxels, but is not working quite well can you
   check the original example and fix it?

   https://github.com/uuuulala/Threejs-voxel-art-tutorial/

2. Remove the models, use primitives or models we got already on the repo

## Dissolve demos: augment with edge particles + bloom (not a port) — 2026-10-31 20:30

1. I got some dissolve demos already, one wit webgl and one with webGPU. but they are not as polish
   as this, mine dont' have particles or post processing. can you add them

   https://github.com/JatinChopra/emissive-dissolve-effect

2. I'm really sorry this is my bad prompt . you copy and paste all the code. no no I don't need it
   to be exact. I have a demo running and the idea wasnot replace it but to augment it adding the
   particles and the post processing. can you go back bring the earth, remove all the assets that
   you added and just augmenting this please

## PencilLines post-processing demo — 2026-10-31 22:00

1. Create a new demo based on: https://github.com/mayacoda/pencil-lines

2. beautiful only low the strengh of the motion bloom at 0.2 please

3. [@Jaime bboy JT; 31 Oct, 20 35.mp4](file:///C:/Users/Jaime/Downloads/Jaime%20bboy%20JT;%2031%20Oct,%2020%2035.mp4)
   This is the thumbnail

2. [@Jaime bboy JT; 31 Oct, 20 37.mp4](file:///C:/Users/Jaime/Downloads/Jaime%20bboy%20JT;%2031%20Oct,%2020%2037.mp4)
   This is the thumbnail

## Divine Fire overlay-mesh burning effect demo — 2026-11-03 12:00

1. Can you see, read and undertand this tech? before any coding just tell me what you see, how you
   would implement it in threejs
   https://simonschreibt.de/gat/divine-fire/

2. ok create a new demo, apply this effect in a rehusable way so we can create a scene with 4
   meshes, a box a sphere a jaimeAvatar and an ant

   Put the in a 2 by 2 layout on the z axis

   for the trigger use the tweakpane, in conjuntion with any other property you find usefull here

3. [@DivideFire.mp4](file:///C:/Users/Jaime/Downloads/DivideFire.mp4) thumbnail

## Rapier cloth simulation demo — 2026-11-03 18:00

1. We got tres/rapier right, can you create a very simple cloth simulation? how would you do that?

   In my mind there is a ball, and the cloth fall to the ball (the cloth is located above the ball)

2. I think we can update tres/rapier

3. [@ClothSimulation.mp4](file:///C:/Users/Jaime/Downloads/ClothSimulation.mp4) Thumbnail

## Procedural lizard video analysis — 2026-11-04 22:26

1. Can you see the video and understand this?
   https://www.reddit.com/r/IndieDev/comments/1nft3h1/procedural_lizard_in_10_steps/

   WHat you undertand, whad you see? how would you do that on threejs?

## Smart rockets genetic algorithm demo — 2026-11-10 12:00

1. Create a new demo for "the nature of code" with it's tag, basedOn
   https://natureofcode.com/genetic-algorithms/#evolving-forces-smart-rockets I want a result
   similar to the example 9.2

2. [@SmartRockets.mp4](file:///C:/Users/Jaime/Downloads/SmartRockets.mp4) Your thumbnail please

## HTML-in-canvas invert split demo — 2026-11-17 12:00

1. Create a new demo, random tag. using html-in-canvas, the new experimental browser API with
   threejs.

   For the demo I want a very simple, generic navbar, hero section (title, description, img) no
   scroll use all the height of the viewport but no more and very important use only black an
   white colour, no grey no other colour just black and white.

   The effect is defined as: I want a division bar, from one side show the normal colours and from
   the other side the invert version of the colour, this division var is vertical and is
   controlled by the mouse. in order to do this we should use the html-in-canvas so the side
   actually runs normal DOM elements, no custom meshes or anything like that.

2. I don't get it. I can see the canvas, and the division, but I can see any of the text or the
   simple page, why is that? I got the flac active and the elements on the devtools doesn't show
   any element like a title, or navbar, etc

3. Perfect thanks, last detail can we rotate the line a little just to be a little vertical

4. [@InvertSplit.mp4](file:///C:/Users/Jaime/Downloads/InvertSplit.mp4) add the thumnail

## GPU Gems 2 ch.38 real-time global illumination demo — 2026-11-23 12:00

1. Create a new demo under, gpugems tag. based and following code of:
   https://developer.nvidia.com/gpugems/gpugems2/part-v-image-oriented-computing/chapter-38-high-quality-global-illumination

   this chapter prescribe, originally an offline GI. maybe with this new generations of GPU we can
   implement this using threejs in realtime (even with less FPS what do you think?

   Do not forget tweakpane) anti-aliasing is not necessary on this ocassion.

2. it flicks quite a lot, how to reduce it? (make no code changes just tell me which parameter
   should I tweak)

3. Let's add the anti-aliasing

4. I still see lines, where it shouldn't why is that? I got lines for example on the box (quite
   visible) even when the scene is not flickering anymore, do you want to open an instance of
   chrome and see them?

5. yes is exactly that, shadow acne. fix it please

6. [@GI.mp4](file:///C:/Users/Jaime/Downloads/GI.mp4) Here is the thumbnail

## GPU Gems 2 ch.37 octree textures: paint + liquid on a donut — 2026-11-23 15:10

1. Create a 2 new demos. they are related maybe we can share some logic, based on octree
   https://developer.nvidia.com/gpugems/gpugems2/part-v-image-oriented-computing/chapter-37-octree-textures-gpu

   1) paint demo with a texture exporter, for this let's just have a box
   2) simulation liquid on texture, for this let's do it on a donut

   Do not forget tweakpane

2. The octreeLiquid demo is not working, no errors but nothing appears on screen

3. Now that I see the demo, defiently we can merge them they are very similar right? what do you think?

4. ok let's merge it having the donuts as based. rain should be off by default

5. [@Octree.mp4](file:///C:/Users/Jaime/Downloads/Octree.mp4) thumbnail

## GPU Gems 2 ch.39 progressive refinement radiosity demo — 2026-11-24 10:00

1. Create a new demo based on:
   https://developer.nvidia.com/gpugems/gpugems2/part-v-image-oriented-computing/chapter-39-global-illumination-using-progressive

   use tweakpane, this needs to be realtime,

2. [@ProgressiveRadiosity.mp4](file:///C:/Users/Jaime/Downloads/ProgressiveRadiosity.mp4) thumbnail

## Flow Shield demo (pmndrs R3F sci-fi shield blog) — 2026-12-01 10:00

1. Can you create a new demo based on: https://pmnd.rs/blog/creating-flow-shield/

2. [@FlowShield.mp4](file:///C:/Users/Jaime/Downloads/FlowShield.mp4) thumnail

## GPU Gems 2 ch.40 Canny edge detector demo — 2026-12-01 12:00

1. https://developer.nvidia.com/gpugems/gpugems2/part-v-image-oriented-computing/chapter-40-computer-vision-gpu

   Can you create a new demo in which the user upload an image and we provide only the (Canny Edge Detector) (extracted from this chapter)

2. did you use the algorithm on the book? can it be improved?

3. what is better for performance, is working well but is slow

4. yes let's apply the 1 and 2

5. [@cannyedgedetector.mp4](file:///C:/Users/Jaime/Downloads/cannyedgedetector.mp4)  Thumbnail

## Relighting images with depth maps demo (Codrops) — 2026-12-08 19:35

1. Create a new demo based on: https://tympanus.net/codrops/2026/08/19/relighting-images-with-depth-maps-and-three-js/

2. all good BUT I don't want to use those images, not sure about the licenses, can you explore my current images and use the most adecuated

3. [@Relighting-images.mp4](file:///C:/Users/Jaime/Downloads/Relighting-images.mp4)  thumbnail

4. Does this technique create their normals and depth images?

## Scissor-test tile cache demo — 2026-12-08 20:05

1. Let's create a new demo: Scissors tech cache

   The idea is simple using cache in spesific part of the app and only update what is in motion:

   1) Create a very simple scene, with a #111 background colour, a rotating sphere with the earth textures on the middle a grid helper, we can put some starts using <stars> component from cientos

   2) We need to divide the scene in grid we will use scissors test to cache the cells of the scene that are not in motion, bascially no rerender all the scene but only the ceels in motion.

   3) on the tweakpane you can add a dbuge for the cells, an any other parameter you find adecuated, but is very important to add a debug motion, that show the cells being render (on green) and the cells in cache (on red).

## Aura WebGPU fire demo (LinkedIn technical breakdown) — 2026-12-08 19:40

1. Create a new demo based on: https://www.linkedin.com/pulse/aura-webgpu-technical-breakdown-hardik-bhansali--uwgwc/

   Use a model that is on this current project

2. [@ScissorTestCache.mp4](file:///C:/Users/Jaime/Downloads/ScissorTestCache.mp4) Thumbnail

2. It works, but is very very slow, how can we improve the fps?

3. [@aura.mp4](file:///C:/Users/Jaime/Downloads/aura.mp4) Aura thumnail

## Home page drift wall + fixed top navbar redesign — 2026-12-22 10:00

1. Let's try sonmething new, we got a grid masonry for this repo, can we try this component: https://vue-bits.dev/components/drift-wall

   Maintaining the same filter and search inputs

2. let's re-arrange some elements, our searchbar is going to be our navbar (put it at the top of the page, it remains at the top always as if fix position)

   we will create a navbar that will contain at the left the nuumber of demos, and at the right my RRSS.

   Let's get rid all of the text.

   The driff wall ocupy all the screen

   The items on the drift-wall are way to dark diffictul to see anything fix it please

3. let's reduce the parallax effect, pause on hover,, reduce the speed, and increase the size ofd the card while also reducing the number of columns

4. LOL the number of demos and the RRSS are in a footer

5. maximum 4 columns, increase the size card a little, we need a small padding in both sizes left and right.

   are you taking into account responsiveness?

6. Why my images are not loading?

7. open the chrome instance, can we make sure the drift wall is a little more centered, it look like is leaning to the right

   Also in big screen let's add 5 column max with a little less size on the cards

8. let's add animation to the transition between when you open the filters (only open close animation is not necvessary)

9. Let's center the filter chips

10. no pauseOnHover

11. lastly we got a strong white colour on the navbar, can we have something more sutil? like a gradient or somthing

12. Close the chrome instance

13. We got a UX problem, if I filter for example for "fire" or "logo" the element get repeated on that column, infinetly this look bad. how would you solve that?

14. ok I like your idea go

15. I got something, are we always showing 5 columns no matter what screen width? can we dinamically adjust this number depending on the screen width? we stablish that a max 5 for biggest screen works well, but for mobile only 1 or 2 column is the desired

16. Let's try adding this as a background: https://vue-bits.dev/c/backgrounds/magic-rings

    Ripple preset, speed 0.2, ring count 3, base radius 0.5, glow 0.55, line thickness 1px, no mouse interaction whatsoever, no parallax nothing

17. ok revert that last bg change please is not working well

18. let's try with this:

    Let's try adding this as a background:

    background-color: #E5E5F7;
    opacity: 0.8;
    background-image: radial-gradient(circle, #444CF7 1.2px, transparent 1.2px);
    background-size: 15px 15px;

    adjust the colours to match our current bg

19. Can we make our cards no transparent?

20. unmm but the cards items on my driff-wall get very transparent when they are at the very top (when they are in view they look good)
