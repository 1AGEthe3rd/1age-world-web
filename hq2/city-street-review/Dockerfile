FROM node:22-bookworm-slim AS build
WORKDIR /src
COPY . .
RUN node scripts/import-dc-city-streets.mjs && node scripts/import-dc-topology.mjs && cp dc-topology-review/inventory.json dc-street-review/intersections.json && node scripts/audit-dc-intersections.mjs
RUN cp hq2/city-street-review/index.html hq2/city-street-review/surface.html world/geography/road-surface.mjs world/geography/junction-navigation.mjs dc-street-review/
FROM python:3.12-slim
WORKDIR /preview
COPY --from=build /src/dc-street-review/ .
ENV PORT=8080
CMD ["sh","-c","python -m http.server ${PORT} --bind 0.0.0.0"]
