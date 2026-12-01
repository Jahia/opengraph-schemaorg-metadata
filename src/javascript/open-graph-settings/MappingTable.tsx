import {
  Button,
  Paper,
  Table,
  TableBody,
  TableBodyCell,
  TableHead,
  TableHeadCell,
  TableRow,
  Typography,
} from "@jahia/moonstone";
import { Delete, Edit } from "@jahia/moonstone/dist/icons";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { NAMESPACE } from "../i18n.ts";
import styles from "./MappingTable.module.css";
import type { TypeMapping } from "./openGraph.gql.ts";

const OG_TYPE_WIDTH = 140;
const SCHEMA_TYPE_WIDTH = 140;
const TEMPLATE_WIDTH = 140;
// "Confirmer la suppression" and "Annuler", the widest pair of buttons of the three languages.
const ACTIONS_WIDTH = 260;
// The content type and the Open Graph properties share the width that the other columns leave.
const FLUID_MIN_WIDTH = 160;
// Below this width, the table scrolls sideways instead of shrinking the content type and the Open Graph properties.
const TABLE_MIN_WIDTH = TEMPLATE_WIDTH + OG_TYPE_WIDTH + SCHEMA_TYPE_WIDTH + ACTIONS_WIDTH + 2 * FLUID_MIN_WIDTH;

const px = (width: number) => `${width}px`;
const fluidStyle = { minWidth: px(FLUID_MIN_WIDTH) };

const propertiesOf = (mapping: TypeMapping) =>
  mapping.properties.map(property => `${property.ogProperty} ← ${property.sourceProperty}`).join(", ");

const schemaPropertiesOf = (mapping: TypeMapping) =>
  mapping.schemaProperties.map(property => `${property.schemaProperty} ← ${property.sourceProperty}`).join(", ");

// The whole name of the content type, for a cell too narrow to show it.
const contentTypeTitleOf = ({ nodeType, nodeTypeDisplayName }: TypeMapping) =>
  nodeTypeDisplayName && nodeTypeDisplayName !== nodeType ? `${nodeTypeDisplayName} (${nodeType})` : nodeType;

type MappingTableProps = Readonly<{
  mappings: TypeMapping[];
  onEdit: (mapping: TypeMapping) => void;
  onDelete: (mapping: TypeMapping) => Promise<void>;
}>;

export const MappingTable = ({ mappings, onEdit, onDelete }: MappingTableProps) => {
  const { t } = useTranslation(NAMESPACE);
  // The uuid of the mapping whose row shows "Confirm deletion".
  const [confirming, setConfirming] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const confirmDeletion = async (mapping: TypeMapping) => {
    setIsDeleting(true);
    await onDelete(mapping);
    setIsDeleting(false);
    setConfirming(null);
  };

  const contentTypeOf = ({ nodeType, nodeTypeDisplayName }: TypeMapping) => {
    if (!nodeTypeDisplayName || nodeTypeDisplayName === nodeType) {
      return nodeType;
    }

    return (
        <>
            {nodeTypeDisplayName}
            {" "}
            <Typography component="span" variant="caption">({nodeType})</Typography>
        </>
    );
  };

  const actionsOf = (mapping: TypeMapping) => {
    if (confirming === mapping.uuid) {
      return (
          <>
              <Button data-sel-role="osm-confirm-delete"
                      color="danger"
                      label={t("mappings.list.confirmDelete")}
                      isDisabled={isDeleting}
                      onClick={() => confirmDeletion(mapping)}
              />
              {" "}
              <Button data-sel-role="osm-cancel-delete"
                      variant="ghost"
                      label={t("mappings.list.cancel")}
                      isDisabled={isDeleting}
                      onClick={() => setConfirming(null)}
              />
          </>
      );
    }

    return (
        <>
            <Button data-sel-role="osm-edit"
                    variant="ghost"
                    icon={<Edit/>}
                    label={t("mappings.list.edit")}
                    onClick={() => onEdit(mapping)}
            />
            {" "}
            <Button data-sel-role="osm-delete"
                    variant="ghost"
                    icon={<Delete/>}
                    label={t("mappings.list.delete")}
                    onClick={() => setConfirming(mapping.uuid)}
            />
        </>
    );
  };

  return (
      <Paper hasPadding={false} className={styles.scroller} data-sel-role="osm-mappings">
          <Table style={{ minWidth: px(TABLE_MIN_WIDTH) }}>
              <TableHead>
                  <TableRow>
                      <TableHeadCell style={fluidStyle}>{t("mappings.list.contentType")}</TableHeadCell>
                      <TableHeadCell width={px(TEMPLATE_WIDTH)}>{t("mappings.list.template")}</TableHeadCell>
                      <TableHeadCell width={px(OG_TYPE_WIDTH)}>{t("mappings.list.ogType")}</TableHeadCell>
                      <TableHeadCell width={px(SCHEMA_TYPE_WIDTH)}>{t("mappings.list.schemaType")}</TableHeadCell>
                      <TableHeadCell style={fluidStyle}>{t("mappings.list.properties")}</TableHeadCell>
                      <TableHeadCell width={px(ACTIONS_WIDTH)}>{t("mappings.list.actions")}</TableHeadCell>
                  </TableRow>
              </TableHead>
              <TableBody>
                  {mappings.map(mapping => (
                      <TableRow key={mapping.uuid}
                                data-sel-role="osm-mapping-row"
                                data-sel-node-type={mapping.nodeType}
                                data-sel-template={mapping.templateName ?? ""}
                      >
                          <TableBodyCell style={fluidStyle} title={contentTypeTitleOf(mapping)}>
                              {contentTypeOf(mapping)}
                          </TableBodyCell>
                          <TableBodyCell width={px(TEMPLATE_WIDTH)}>
                              {mapping.templateName ?? t("mappings.list.anyTemplate")}
                          </TableBodyCell>
                          <TableBodyCell width={px(OG_TYPE_WIDTH)} data-sel-role="osm-og-type">
                              {mapping.ogType ?? t("mappings.list.noOgType")}
                          </TableBodyCell>
                          <TableBodyCell width={px(SCHEMA_TYPE_WIDTH)}
                                         data-sel-role="osm-schema-type"
                                         title={schemaPropertiesOf(mapping)}
                          >
                              {mapping.schemaType ?? t("mappings.list.noSchemaType")}
                          </TableBodyCell>
                          <TableBodyCell style={fluidStyle} title={propertiesOf(mapping)}>
                              {propertiesOf(mapping)}
                          </TableBodyCell>
                          <TableBodyCell width={px(ACTIONS_WIDTH)}>{actionsOf(mapping)}</TableBodyCell>
                      </TableRow>
                  ))}
              </TableBody>
          </Table>
      </Paper>
  );
};
