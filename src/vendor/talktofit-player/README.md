Copy of `web/src/player` from
https://github.com/cihataykas/talktofit-3d-exercises at v2.2.4 (MIT, see LICENSE).

`index.ts` has these changes. The other files are unmodified.

- `PlayerOptions.library` replaces `PlayerOptions.data`, so downloads can be shared and started early.
- `tick` draws at the clip's frame rate (30 per second) unless the camera is being moved.
- `load` starts half a frame in, so uneven screen timing does not repeat or skip a pose.

The data files are made smaller by `scripts/build-exercise-models.ts`, and
`src/lib/exercise-model-library.ts` reads them. To update, replace these files, apply the changes
above and run the script on the new `data` folder.
