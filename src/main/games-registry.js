'use strict';

const path = require('path');
const guessTheWordManifest = require('../games/guess-the-word/manifest');
const guessTheWordIpc = require('../games/guess-the-word/ipc');
const quizManifest = require('../games/multiple-choice-quiz/manifest');
const quizIpc = require('../games/multiple-choice-quiz/ipc');
const qnaManifest = require('../games/question-answer/manifest');
const qnaIpc = require('../games/question-answer/ipc');

function entry(manifest, ipc, dirName) {
  return {
    id: manifest.id,
    title: manifest.title,
    description: manifest.description,
    registerIpc: ipc.registerIpc,
    controllerHtml: path.join(__dirname, '..', 'games', dirName, 'renderer', 'controller', 'index.html'),
    displayHtml: path.join(__dirname, '..', 'games', dirName, 'renderer', 'display', 'index.html'),
  };
}

// To add a new game: create src/games/<id>/ following the same shape
// (manifest.js, gameState.js, ipc.js, renderer/controller, renderer/display)
// and add one entry here. Nothing else needs to change.
module.exports = [
  entry(guessTheWordManifest, guessTheWordIpc, 'guess-the-word'),
  entry(quizManifest, quizIpc, 'multiple-choice-quiz'),
  entry(qnaManifest, qnaIpc, 'question-answer'),
];
