import {
  Button,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  Paper,
  Table,
  TableBody,
  TableBodyCell,
  TableHead,
  TableHeadCell,
  TableRow,
  Tooltip,
  Typography,
} from "@jahia/moonstone";
import { Delete, Edit } from "@jahia/moonstone/dist/icons";
import { useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { NAMESPACE, RAW } from "../i18n.ts";
import styles from "./MappingTable.module.css";
import type { TypeMapping } from "./openGraph.gql.ts";

// The content type and the Open Graph properties share the width that these columns leave.
const TEMPLATE_WIDTH = "120px";
const OG_TYPE_WIDTH = "110px";
const SCHEMA_TYPE_WIDTH = "130px";
// Two icon buttons, or the header "Aktionen".
const ACTIONS_WIDTH = "96px";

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
  // The mapping that the dialog asks to delete.
  const [confirming, setConfirming] = useState<TypeMapping | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const confirmDeletion = async (mapping: TypeMapping) => {
    setIsDeleting(true);
    await onDelete(mapping);
    setIsDeleting(false);
    setConfirming(null);
  };

  const templateOf = (mapping: TypeMapping) => mapping.templateName ?? t("mappings.list.anyTemplate");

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

  const actionButton = (role: string, icon: ReactElement, label: string, onClick: () => void) => (
      <Tooltip label={label} className={styles.action}>
          <Button data-sel-role={role} variant="ghost" icon={icon} aria-label={label} onClick={onClick}/>
      </Tooltip>
  );

  const deleteMessageOf = (mapping: TypeMapping) => {
    const contentType = contentTypeTitleOf(mapping);
    if (mapping.templateName) {
      return t("mappings.list.deleteMessage", { contentType, template: mapping.templateName, ...RAW });
    }

    return t("mappings.list.deleteMessageAnyTemplate", { contentType, ...RAW });
  };

  const deleteDialog = (mapping: TypeMapping) => (
      <Modal isOpen
             size="small"
             data-sel-role="osm-delete-dialog"
             onOpenChange={open => {
               if (!open && !isDeleting) {
                 setConfirming(null);
               }
             }}
      >
          <>
              <ModalHeader title={t("mappings.list.deleteTitle")}/>
              <ModalBody>
                  <Typography>{deleteMessageOf(mapping)}</Typography>
              </ModalBody>
              <ModalFooter>
                  <Button data-sel-role="osm-confirm-delete"
                          color="danger"
                          label={t("mappings.list.confirmDelete")}
                          isDisabled={isDeleting}
                          onClick={() => confirmDeletion(mapping)}
                  />
                  <Button data-sel-role="osm-cancel-delete"
                          variant="ghost"
                          label={t("mappings.list.cancel")}
                          isDisabled={isDeleting}
                          onClick={() => setConfirming(null)}
                  />
              </ModalFooter>
          </>
      </Modal>
  );

  return (
      <Paper hasPadding={false} data-sel-role="osm-mappings">
          <Table>
              <TableHead>
                  {/* A narrow column wraps a header such as "Type de contenu ou mixin" on three lines. */}
                  <TableRow hasMultipleLines>
                      <TableHeadCell>{t("mappings.list.contentType")}</TableHeadCell>
                      <TableHeadCell width={TEMPLATE_WIDTH}>{t("mappings.list.template")}</TableHeadCell>
                      <TableHeadCell width={OG_TYPE_WIDTH}>{t("mappings.list.ogType")}</TableHeadCell>
                      <TableHeadCell width={SCHEMA_TYPE_WIDTH}>{t("mappings.list.schemaType")}</TableHeadCell>
                      <TableHeadCell>{t("mappings.list.properties")}</TableHeadCell>
                      <TableHeadCell width={ACTIONS_WIDTH}>{t("mappings.list.actions")}</TableHeadCell>
                  </TableRow>
              </TableHead>
              <TableBody>
                  {mappings.map(mapping => (
                      <TableRow key={mapping.uuid}
                                data-sel-role="osm-mapping-row"
                                data-sel-node-type={mapping.nodeType}
                                data-sel-template={mapping.templateName ?? ""}
                      >
                          <TableBodyCell title={contentTypeTitleOf(mapping)}>{contentTypeOf(mapping)}</TableBodyCell>
                          <TableBodyCell width={TEMPLATE_WIDTH} title={templateOf(mapping)}>
                              {templateOf(mapping)}
                          </TableBodyCell>
                          <TableBodyCell width={OG_TYPE_WIDTH} data-sel-role="osm-og-type" title={mapping.ogType ?? ""}>
                              {mapping.ogType ?? t("mappings.list.noOgType")}
                          </TableBodyCell>
                          <TableBodyCell width={SCHEMA_TYPE_WIDTH}
                                         data-sel-role="osm-schema-type"
                                         title={schemaPropertiesOf(mapping)}
                          >
                              {mapping.schemaType ?? t("mappings.list.noSchemaType")}
                          </TableBodyCell>
                          <TableBodyCell title={propertiesOf(mapping)}>{propertiesOf(mapping)}</TableBodyCell>
                          <TableBodyCell width={ACTIONS_WIDTH}>
                              {actionButton("osm-edit", <Edit/>, t("mappings.list.edit"), () => onEdit(mapping))}
                              {actionButton("osm-delete", <Delete/>, t("mappings.list.delete"), () => setConfirming(mapping))}
                          </TableBodyCell>
                      </TableRow>
                  ))}
              </TableBody>
          </Table>
          {confirming && deleteDialog(confirming)}
      </Paper>
  );
};
