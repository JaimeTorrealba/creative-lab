<script setup>
defineProps({
  imgSize: { type: Number, default: 42 }
})
</script>
<template>
  <div class="is-flex is-flex-wrap-wrap is-align-items-center is-justify-content-center">
    <a href="https://twitter.com/jaimebboyjt" rel="noreferrer" target="_blank" class="mx-3">
      <img cover src="/images/twitter-logo.svg" :width="imgSize" :height="imgSize" />
    </a>
    <a href="https://github.com/JaimeTorrealba" rel="noreferrer" target="_blank" class="mx-3">
      <img src="/images/github-logo.svg" :width="imgSize" :height="imgSize" />
    </a>
    <a
      href="https://www.linkedin.com/in/jaime-torrealba-cordova/"
      rel="noreferrer"
      target="_blank"
      class="mx-3"
    >
      <img src="/images/Linkedin-logo.svg" :width="imgSize" :height="imgSize" />
    </a>
    <a href="https://codepen.io/jaime_torrealba" rel="noreferrer" target="_blank" class="mx-3">
      <img src="/images/codepen-logo.svg" :width="imgSize" :height="imgSize" />
    </a>
  </div>
</template>
