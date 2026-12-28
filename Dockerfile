# syntax=docker/dockerfile:1
# One production image per Next.js app (ADR-0011). Build from the repo root:
#   docker buildx build --build-arg APP=customer --build-arg PORT=3000 \
#     --build-arg API_ENV=CUSTOMER_API_ORIGIN=http://127.0.0.1:8080 \
#     --secret id=npm_token,env=NPM_TOKEN .
# APP is customer, admin or web. API_ENV is the app's API origin; the app runs in its
# API's network namespace, so the origin is loopback. For the web app, API_ENV carries its
# build-time public values instead (NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_CONSOLE_URL).
# NPM_TOKEN (read:packages) is a build secret: it never reaches a layer or the image.
# The runtime image is distroless: no shell, no package manager, non-root user.
ARG NODE_IMAGE=node:26.13.1-bookworm-slim@sha256:0042e17d232a87a2cd485be1da7900fca4d10a4ad11b29e9285da1d2e54798c9
ARG RUNTIME_IMAGE=gcr.io/distroless/nodejs26-debian13:nonroot@sha256:1999add58ac3e8267655ac284abb7a518edd4bc39c2d41fa77beb50844421661

FROM ${NODE_IMAGE} AS build
ARG APP
ARG API_ENV=""
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /repo
RUN case "${APP}" in customer|admin|web) ;; *) echo "APP must be customer, admin or web"; exit 1 ;; esac
RUN npm install --global --ignore-scripts pnpm@12.30.1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc turbo.json ./
COPY src ./src
RUN --mount=type=secret,id=npm_token,required=true \
    printf '//npm.pkg.github.com/:_authToken=%s\n' "$(cat /run/secrets/npm_token)" > /root/.npmrc \
    && pnpm install --frozen-lockfile --filter "@patchpilot/${APP}..." \
    ; status=$?; rm -f /root/.npmrc; exit $status
RUN env ${API_ENV} pnpm --filter "@patchpilot/${APP}" run build
# A fixed path, so the runtime command needs no build argument.
RUN mkdir /out && cp -a "src/${APP}/.next/standalone/." /out/ \
    && mv "/out/src/${APP}" /out/src/app \
    && cp -a "src/${APP}/.next/static" /out/src/app/.next/static

FROM ${RUNTIME_IMAGE}
ARG APP
ARG PORT=3000
LABEL org.opencontainers.image.title="patchpilot-${APP}-web" \
      org.opencontainers.image.source="https://github.com/sohantalukder/patchpilot-FE"
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=${PORT}
WORKDIR /app
COPY --from=build /out ./
USER 65532:65532
EXPOSE ${PORT}
CMD ["src/app/server.js"]
